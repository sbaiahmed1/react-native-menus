#import "MenuView.h"
#import <ImageIO/ImageIO.h>

#import <react/renderer/components/MenuViewSpec/ComponentDescriptors.h>
#import <react/renderer/components/MenuViewSpec/EventEmitters.h>
#import <react/renderer/components/MenuViewSpec/Props.h>
#import <react/renderer/components/MenuViewSpec/RCTComponentViewHelpers.h>

#import <React/RCTConversions.h>

#include <algorithm>
#include <tuple>

using namespace facebook::react;

// Codegen only provides operator== when RN_SERIALIZABLE_STATE is enabled.
static auto menuFields(const MenuViewMenuItemsStruct &item)
{
    return std::tie(item.parent, item.identifier, item.title, item.subtitle, item.iosSymbol, item.iosImage, item.iconSize,
                    item.iconUri, item.iconCircular,
                    item.role, item.checked, item.mixed, item.keepOpenOnSelect, item.destructive, item.disabled,
                    item.displayInline, item.iosDisplayInline, item.separatorBefore, item.color, item.tintColor, item.accessibilityLabel,
                    item.accessibilityHint, item.testID);
}

// Bound both the work per presentation and the data passed to ImageIO. Check
// each chunk too, since a server can omit Content-Length or compress the body.
static constexpr NSUInteger kMenuIconBytes = 1024 * 1024;
static constexpr NSUInteger kMenuIconDownloads = 64;

@interface RNMenusIconDownload : NSObject <NSURLSessionDataDelegate>
@property (nonatomic, strong) NSMutableData *data;
@property (nonatomic, copy) void (^completion)(NSData *);
@end

@implementation RNMenusIconDownload

- (void)URLSession:(NSURLSession *)session dataTask:(NSURLSessionDataTask *)task
    didReceiveResponse:(NSURLResponse *)response
    completionHandler:(void (^)(NSURLSessionResponseDisposition))completionHandler
{
    NSInteger status = [response isKindOfClass:NSHTTPURLResponse.class] ? ((NSHTTPURLResponse *)response).statusCode : 0;
    if (status < 200 || status >= 300 || response.expectedContentLength > (int64_t)kMenuIconBytes) {
        completionHandler(NSURLSessionResponseCancel);
        return;
    }
    _data = [NSMutableData data];
    completionHandler(NSURLSessionResponseAllow);
}

- (void)URLSession:(NSURLSession *)session dataTask:(NSURLSessionDataTask *)task didReceiveData:(NSData *)chunk
{
    if (!_data || chunk.length > kMenuIconBytes - _data.length) {
        _data = nil;
        [task cancel];
        return;
    }
    [_data appendData:chunk];
}

- (void)URLSession:(NSURLSession *)session task:(NSURLSessionTask *)task didCompleteWithError:(NSError *)error
{
    _completion(!error && _data.length ? _data : nil);
}

@end

// Observe UIKit's presentation lifecycle, including dismissal without a selection.
@interface RNMenusButton : UIButton
@property (nonatomic, copy) NSString *previewTitle;
@property (nonatomic, copy) NSString *previewBody;
@property (nonatomic) CGPoint menuOffset;
@property (nonatomic) MenuViewMenuAlignment alignment;
@property (nonatomic, copy) void (^visibilityChanged)(BOOL);
@property (nonatomic, strong) UIContextMenuConfiguration *dismissingConfiguration;
@end

@implementation RNMenusButton

- (void)notifyVisibility:(BOOL)visible
{
    if (self.visibilityChanged) self.visibilityChanged(visible);
}

- (CGPoint)menuAttachmentPointForConfiguration:(UIContextMenuConfiguration *)configuration
{
    if (self.alignment == MenuViewMenuAlignment::Auto) {
        CGPoint point = [super menuAttachmentPointForConfiguration:configuration];
        return CGPointMake(point.x + self.menuOffset.x, point.y + self.menuOffset.y);
    }
    BOOL rtl = self.effectiveUserInterfaceLayoutDirection == UIUserInterfaceLayoutDirectionRightToLeft;
    CGFloat x = CGRectGetMidX(self.bounds);
    if (self.alignment != MenuViewMenuAlignment::Center) {
        BOOL right = (self.alignment == MenuViewMenuAlignment::End) != rtl;
        x = right ? CGRectGetMaxX(self.bounds) : CGRectGetMinX(self.bounds);
    }
    return CGPointMake(x + self.menuOffset.x, CGRectGetMaxY(self.bounds) + self.menuOffset.y);
}

- (void)contextMenuInteraction:(UIContextMenuInteraction *)interaction
    willDisplayMenuForConfiguration:(UIContextMenuConfiguration *)configuration
    animator:(id<UIContextMenuInteractionAnimating>)animator
{
    [self finishPendingDismissal];
    [super contextMenuInteraction:interaction willDisplayMenuForConfiguration:configuration animator:animator];
    [self notifyVisibility:YES];
}

- (void)finishPendingDismissal
{
    // A quick reopen can interrupt the previous dismissal. Deliver the close
    // before opening again so its completion cannot cancel a new request.
    if (self.dismissingConfiguration) {
        self.dismissingConfiguration = nil;
        [self notifyVisibility:NO];
    }
}

- (void)contextMenuInteraction:(UIContextMenuInteraction *)interaction
    willEndForConfiguration:(UIContextMenuConfiguration *)configuration
    animator:(id<UIContextMenuInteractionAnimating>)animator
{
    [super contextMenuInteraction:interaction willEndForConfiguration:configuration animator:animator];
    [self finishDismissal:configuration animator:animator];
}

- (void)finishDismissal:(UIContextMenuConfiguration *)configuration animator:(id<UIContextMenuInteractionAnimating>)animator
{
    if (animator) {
        self.dismissingConfiguration = configuration;
        [animator addCompletion:^{
            if (self.dismissingConfiguration != configuration) return;
            self.dismissingConfiguration = nil;
            [self notifyVisibility:NO];
        }];
    } else {
        [self notifyVisibility:NO];
    }
}

@end

@interface MenuView () <RCTMenuViewViewProtocol, UIContextMenuInteractionDelegate>
@end

@implementation MenuView {
    UIView *_childView;
    RNMenusButton *_menuButton;
    UIContextMenuInteraction *_previewInteraction;
    BOOL _presentingPreview;
    BOOL _menuVisible;
    UIMenu *_pendingMenu;
    NSMutableDictionary<NSString *, UIImage *> *_icons;
    NSMutableDictionary<NSString *, NSProgress *> *_iconTasks;
    NSUInteger _remainingIconDownloads;
    BOOL _refreshingIcons;
    UIColor *_textColor;
    UIColor *_checkedColor;
    UIColor *_uncheckedColor;
    BOOL _longPress;
    BOOL _hasPrimaryPress;
    NSHashTable<UIView *> *_disabledViews;
    BOOL _disabled;
    NSString *_accessibilityLabelProp;
    NSString *_menuAccessibilityHint;
    NSString *_menuTitle;
    BOOL _enforceMinimumTouchTarget;
}

// WCAG 2.2 target size (minimum). Applied to hit-testing only, never to layout.
static const CGFloat kMinimumTouchTargetSize = 44.0;

+ (ComponentDescriptorProvider)componentDescriptorProvider
{
    return concreteComponentDescriptorProvider<MenuViewComponentDescriptor>();
}

- (instancetype)initWithFrame:(CGRect)frame
{
    if (self = [super initWithFrame:frame]) {
        static const auto defaultProps = std::make_shared<const MenuViewProps>();
        _props = defaultProps;
        _disabledViews = [NSHashTable weakObjectsHashTable];
        _enforceMinimumTouchTarget = YES;
    }

    return self;
}

- (void)mountChildComponentView:(UIView<RCTComponentViewProtocol> *)childComponentView index:(NSInteger)index
{
    // Only use the first child as the menu trigger
    if (index == 0) {
        // Clean up old child view if exists
        if (_childView && _childView != childComponentView) {
            [self cleanupMenuButton];
            [self restoreUserInteractionForDisabledViews];
        }

        _childView = (UIView *)childComponentView;
    }

    // Let React handle the mounting first
    [super mountChildComponentView:childComponentView index:index];

    // Setup menu trigger after React has properly mounted the view
    if (index == 0) {
        [self disableUserInteractionRecursively:_childView];
        [self setupMenuButton];
    }
}

- (void)unmountChildComponentView:(UIView<RCTComponentViewProtocol> *)childComponentView index:(NSInteger)index
{
    // Clean up our references before React unmounts
    if (index == 0 && _childView == childComponentView) {
        [self cleanupMenuButton];
        [self restoreUserInteractionForDisabledViews];
        _childView = nil;
    }

    // Let React handle the unmounting
    [super unmountChildComponentView:childComponentView index:index];
}

- (void)setupMenuButton
{
    if (_menuButton) {
        // A style-sized anchor may already be visible when its content mounts.
        [self bringSubviewToFront:_menuButton];
        [self updateAccessibility];
        return;
    }
    _menuButton = [RNMenusButton buttonWithType:UIButtonTypeCustom];
    _menuButton.showsMenuAsPrimaryAction = !_longPress;
    [_menuButton addTarget:self action:@selector(primaryPress:) forControlEvents:UIControlEventPrimaryActionTriggered];
    _menuButton.translatesAutoresizingMaskIntoConstraints = NO;
    __weak MenuView *weakSelf = self;
    _menuButton.visibilityChanged = ^(BOOL visible) {
        [weakSelf menuVisibilityChanged:visible];
    };
    [self addSubview:_menuButton];
    [NSLayoutConstraint activateConstraints:@[
        [_menuButton.topAnchor constraintEqualToAnchor:self.topAnchor],
        [_menuButton.leadingAnchor constraintEqualToAnchor:self.leadingAnchor],
        [_menuButton.trailingAnchor constraintEqualToAnchor:self.trailingAnchor],
        [_menuButton.bottomAnchor constraintEqualToAnchor:self.bottomAnchor]
    ]];
    [self updateMenu];
    [self updateAccessibility];
}

- (UIContextMenuConfiguration *)contextMenuInteraction:(UIContextMenuInteraction *)interaction
                       configurationForMenuAtLocation:(CGPoint)location
{
    if (interaction != _previewInteraction || _disabled || !_menuButton.menu) return nil;
    __weak RNMenusButton *button = _menuButton;
    return [UIContextMenuConfiguration configurationWithIdentifier:nil previewProvider:^UIViewController *{
        RNMenusButton *trigger = button;
        if (!trigger) return nil;
        UIViewController *controller = [UIViewController new];
        controller.overrideUserInterfaceStyle = trigger.traitCollection.userInterfaceStyle;
        UIStackView *stack = [UIStackView new];
        stack.backgroundColor = UIColor.systemBackgroundColor;
        stack.axis = UILayoutConstraintAxisVertical;
        stack.spacing = 6;
        stack.layoutMarginsRelativeArrangement = YES;
        stack.directionalLayoutMargins = NSDirectionalEdgeInsetsMake(18, 20, 18, 20);
        for (int i = 0; i < 2; i++) {
            NSString *text = i ? trigger.previewBody : trigger.previewTitle;
            if (!text.length) continue;
            UILabel *label = [UILabel new];
            label.text = text;
            label.numberOfLines = i ? 4 : 2;
            label.font = [UIFont preferredFontForTextStyle:i ? UIFontTextStyleBody : UIFontTextStyleHeadline];
            label.adjustsFontForContentSizeCategory = YES;
            if (!i) label.accessibilityTraits |= UIAccessibilityTraitHeader;
            [stack addArrangedSubview:label];
        }
        controller.view = stack;
        CGFloat width = MIN(340, MAX(1, CGRectGetWidth(trigger.window.bounds) - 40));
        controller.preferredContentSize = [stack systemLayoutSizeFittingSize:CGSizeMake(width, 0)
            withHorizontalFittingPriority:UILayoutPriorityRequired
                  verticalFittingPriority:UILayoutPriorityFittingSizeLevel];
        return controller;
    } actionProvider:^UIMenu *(NSArray<UIMenuElement *> *suggestions) {
        return button.menu;
    }];
}

- (void)contextMenuInteraction:(UIContextMenuInteraction *)interaction
    willDisplayMenuForConfiguration:(UIContextMenuConfiguration *)configuration
    animator:(id<UIContextMenuInteractionAnimating>)animator
{
    if (interaction != _previewInteraction) return;
    [_menuButton finishPendingDismissal];
    _presentingPreview = YES;
    [self menuVisibilityChanged:YES];
}

- (void)contextMenuInteraction:(UIContextMenuInteraction *)interaction
    willEndForConfiguration:(UIContextMenuConfiguration *)configuration
    animator:(id<UIContextMenuInteractionAnimating>)animator
{
    if (interaction != _previewInteraction) return;
    [_menuButton finishDismissal:configuration animator:animator];
}

// UIButton shows a compact action menu. Use a standard context interaction
// for long presses with a preview, retaining the button for taps and open().
- (void)updatePreview
{
    if (!_menuButton || _menuVisible) return;
    const auto &props = *std::static_pointer_cast<MenuViewProps const>(_props);
    _menuButton.previewTitle = @(props.previewTitle.c_str());
    _menuButton.previewBody = @(props.previewBody.c_str());
    BOOL preview = _menuButton.menu && (!props.previewTitle.empty() || !props.previewBody.empty());
    if (preview) {
        _menuButton.contextMenuInteractionEnabled = NO;
        if (!_previewInteraction) {
            _previewInteraction = [[UIContextMenuInteraction alloc] initWithDelegate:self];
            [_menuButton addInteraction:_previewInteraction];
        }
    } else if (_previewInteraction) {
        [_menuButton removeInteraction:_previewInteraction];
        _previewInteraction = nil;
        _menuButton.contextMenuInteractionEnabled = _menuButton.menu != nil;
    }
}

- (BOOL)sendPrimaryPress
{
    if (!_hasPrimaryPress || _disabled || _menuVisible || !_menuButton.menu || !_eventEmitter) return NO;
    std::static_pointer_cast<const MenuViewEventEmitter>(_eventEmitter)->onPrimaryPress({});
    return YES;
}

- (void)primaryPress:(UIButton *)sender
{
    // open() temporarily makes the menu the button's primary action.
    if (!sender.showsMenuAsPrimaryAction) [self sendPrimaryPress];
}

- (void)menuVisibilityChanged:(BOOL)visible
{
    const auto &props = *std::static_pointer_cast<MenuViewProps const>(_props);
    if (visible && !_menuVisible && props.hapticOnOpen) {
        [[[UIImpactFeedbackGenerator alloc] initWithStyle:UIImpactFeedbackStyleLight] impactOccurred];
    }
    if (visible && !_menuVisible) _remainingIconDownloads = kMenuIconDownloads;
    _menuVisible = visible;
    [self syncMenuIcons];
    if (!visible && _pendingMenu) {
        _menuButton.menu = _pendingMenu;
        _pendingMenu = nil;
    }
    if (!visible) {
        _presentingPreview = NO;
        [self updatePreview];
    }
    if (!_eventEmitter) return;
    auto emitter = std::static_pointer_cast<const MenuViewEventEmitter>(_eventEmitter);
    if (visible) {
        emitter->onMenuOpen({});
    } else {
        emitter->onMenuClose({});
    }
}

- (void)disableUserInteractionRecursively:(UIView *)view
{
    if (view.userInteractionEnabled) {
        [_disabledViews addObject:view];
        view.userInteractionEnabled = NO;
    }
    for (UIView *subview in view.subviews) {
        [self disableUserInteractionRecursively:subview];
    }
}

- (void)restoreUserInteractionForDisabledViews
{
    // Create a copy of the objects to iterate over since NSHashTable with weak references
    // can have objects deallocated during iteration
    NSArray<UIView *> *viewsToRestore = [_disabledViews allObjects];

    for (UIView *view in viewsToRestore) {
        // The view might have been deallocated (weak reference), so check if it's still valid
        if (view && view.superview != nil) {
            view.userInteractionEnabled = YES;
        }
    }
    [_disabledViews removeAllObjects];
}

- (void)cleanupMenuButton
{
    if (_menuButton) {
        // A replacement trigger can open before this button's dismissal
        // completes. Close its session once and retire its callbacks now.
        _menuButton.visibilityChanged = nil;
        _pendingMenu = nil;
        if (_menuVisible) [self menuVisibilityChanged:NO];
        [self close];
        [_previewInteraction dismissMenu];
        _previewInteraction = nil;
        [_menuButton removeFromSuperview];
        // Clear the menu to prevent any lingering references
        _menuButton.menu = nil;
        _menuButton = nil;
    }
}

- (void)dealloc
{
    [self cleanupMenuButton];
    [self restoreUserInteractionForDisabledViews];
}

- (void)prepareForRecycle
{
    // A style-only anchor has no child unmount to end its presentation.
    // Retire the button while the original event emitter is still installed.
    [self cleanupMenuButton];
    [self restoreUserInteractionForDisabledViews];
    _childView = nil;
    for (NSProgress *request in _iconTasks.allValues) [request cancel];
    _iconTasks = nil;
    _icons = nil;
    _refreshingIcons = NO;
    [super prepareForRecycle];
}

- (void)updateProps:(Props::Shared const &)props oldProps:(Props::Shared const &)oldProps
{
    const auto &oldViewProps = *std::static_pointer_cast<MenuViewProps const>(_props);
    const auto &newViewProps = *std::static_pointer_cast<MenuViewProps const>(props);

    // Update text color
    if (oldViewProps.color != newViewProps.color) {
        NSString *colorString = [[NSString alloc] initWithUTF8String:newViewProps.color.c_str()];
        _textColor = [self hexStringToColor:colorString];
        if (_textColor) {
            [_menuButton setTitleColor:_textColor forState:UIControlStateNormal];
        }
    }

    // Update checked color
    if (oldViewProps.checkedColor != newViewProps.checkedColor) {
        NSString *colorString = [[NSString alloc] initWithUTF8String:newViewProps.checkedColor.c_str()];
        _checkedColor = [self hexStringToColor:colorString];
    }

    // Update unchecked color
    if (oldViewProps.uncheckedColor != newViewProps.uncheckedColor) {
        NSString *colorString = [[NSString alloc] initWithUTF8String:newViewProps.uncheckedColor.c_str()];
        _uncheckedColor = [self hexStringToColor:colorString];
    }

    _longPress = newViewProps.activationMode == MenuViewActivationMode::LongPress;
    _hasPrimaryPress = newViewProps.hasPrimaryPress;
    _menuButton.showsMenuAsPrimaryAction = !_longPress;

    _disabled = newViewProps.disabled;

    // Accessibility inputs. `accessibilityLabel` comes from the base ViewProps, so an app
    // sets it exactly as it would on any other View.
    _accessibilityLabelProp = newViewProps.accessibilityLabel.empty()
        ? nil
        : [[NSString alloc] initWithUTF8String:newViewProps.accessibilityLabel.c_str()];
    _menuAccessibilityHint = newViewProps.menuAccessibilityHint.empty()
        ? nil
        : [[NSString alloc] initWithUTF8String:newViewProps.menuAccessibilityHint.c_str()];
    _menuTitle = newViewProps.title.empty()
        ? nil
        : [[NSString alloc] initWithUTF8String:newViewProps.title.c_str()];
    _enforceMinimumTouchTarget = newViewProps.enforceMinimumTouchTarget;

    // Update themeVariant
    if (oldViewProps.themeVariant != newViewProps.themeVariant) {
        switch (newViewProps.themeVariant) {
            case MenuViewThemeVariant::Dark:
                self.overrideUserInterfaceStyle = UIUserInterfaceStyleDark;
                break;
            case MenuViewThemeVariant::Light:
                self.overrideUserInterfaceStyle = UIUserInterfaceStyleLight;
                break;
            case MenuViewThemeVariant::System:
            default:
                self.overrideUserInterfaceStyle = UIUserInterfaceStyleUnspecified;
                break;
        }
    }

    const auto &before = oldViewProps.menuItems;
    const auto &after = newViewProps.menuItems;
    bool rebuild = !std::equal(before.begin(), before.end(), after.begin(), after.end(),
                               [](const auto &a, const auto &b) { return menuFields(a) == menuFields(b); }) ||
                   oldViewProps.selectedIdentifier != newViewProps.selectedIdentifier ||
                   oldViewProps.disabled != newViewProps.disabled ||
                   oldViewProps.iosElementSize != newViewProps.iosElementSize ||
                   oldViewProps.title != newViewProps.title;
    bool previewChanged = newViewProps.previewTitle != oldViewProps.previewTitle ||
                          newViewProps.previewBody != oldViewProps.previewBody;
    [super updateProps:props oldProps:oldProps];
    if (previewChanged) [self updatePreview];
    _menuButton.menuOffset = CGPointMake(newViewProps.menuOffsetX, newViewProps.menuOffsetY);
    _menuButton.alignment = newViewProps.menuAlignment;
    if (rebuild) {
        [self syncMenuIcons];
        [self updateMenu];
    }
    [self updateAccessibility];
}

// Downsample off the UI thread, including Metro assets served over HTTP.
// The maximum menu icon size is 48 points on a 3x display.
static UIImage *menuThumbnail(NSURL *url, NSData *data)
{
    CGImageSourceRef source = url.fileURL ? CGImageSourceCreateWithURL((__bridge CFURLRef)url, nil)
        : data ? CGImageSourceCreateWithData((__bridge CFDataRef)data, nil) : nullptr;
    if (!source) return nil;
    NSDictionary *options = @{
        (NSString *)kCGImageSourceCreateThumbnailFromImageAlways: @YES,
        (NSString *)kCGImageSourceCreateThumbnailWithTransform: @YES,
        (NSString *)kCGImageSourceThumbnailMaxPixelSize: @144
    };
    CGImageRef image = CGImageSourceCreateThumbnailAtIndex(source, 0, (__bridge CFDictionaryRef)options);
    CFRelease(source);
    if (!image) return nil;
    UIImage *result = [UIImage imageWithCGImage:image];
    CGImageRelease(image);
    return result;
}

- (void)syncMenuIcons
{
    if (!_menuVisible && !_icons) return;
    const auto &props = *std::static_pointer_cast<MenuViewProps const>(_props);
    NSMutableOrderedSet<NSString *> *uris = [NSMutableOrderedSet orderedSet];
    for (const auto &item : props.menuItems) {
        if (!item.iconUri.empty()) [uris addObject:@(item.iconUri.c_str())];
    }
    for (NSString *key in _icons.allKeys) {
        if (![uris containsObject:key]) [_icons removeObjectForKey:key];
    }
    for (NSString *key in _iconTasks.allKeys) {
        if (!_menuVisible || _disabled || ![uris containsObject:key]) {
            [_iconTasks[key] cancel];
            [_iconTasks removeObjectForKey:key];
        }
    }
    if (!_menuVisible || _disabled || !uris.count) return;
    if (!_icons) {
        _icons = [NSMutableDictionary dictionary];
        _iconTasks = [NSMutableDictionary dictionary];
    }
    __weak MenuView *weakSelf = self;
    for (NSString *key in uris) {
        if (_icons[key] || _iconTasks[key]) continue;
        NSURL *url = [NSURL URLWithString:key];
        if (!url || ![@[@"https", @"http", @"file"] containsObject:url.scheme.lowercaseString]) continue;
        if (!url.fileURL && !_remainingIconDownloads) continue;
        NSProgress *request = [NSProgress progressWithTotalUnitCount:1];
        _iconTasks[key] = request;
        void (^decode)(NSData *) = ^(NSData *data) {
            if (request.cancelled) return;
            UIImage *image = menuThumbnail(url, data);
            dispatch_async(dispatch_get_main_queue(), ^{
                MenuView *view = weakSelf;
                if (!view || view->_iconTasks[key] != request) return;
                [view->_iconTasks removeObjectForKey:key];
                if (!image) return;
                view->_icons[key] = image;
                // Coalesce simultaneous completions into one UIKit update.
                if (view->_refreshingIcons) return;
                view->_refreshingIcons = YES;
                auto icons = view->_icons;
                dispatch_async(dispatch_get_main_queue(), ^{
                    if (view->_icons != icons) return;
                    view->_refreshingIcons = NO;
                    [view updateMenu];
                });
            });
        };
        if (url.fileURL) {
            dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{ decode(nil); });
            continue;
        }
        _remainingIconDownloads--;
        RNMenusIconDownload *download = [RNMenusIconDownload new];
        download.completion = decode;
        NSURLSessionDataTask *task = [NSURLSession.sharedSession dataTaskWithURL:url];
        task.delegate = download;
        __weak NSURLSessionDataTask *weakTask = task;
        request.cancellationHandler = ^{ [weakTask cancel]; };
        [task resume];
    }
}

using MenuLevels = std::vector<std::vector<size_t>>;

static void applyElementSize(UIMenu *menu, MenuViewIosElementSize size)
{
    if (@available(iOS 16.0, *)) {
        switch (size) {
            case MenuViewIosElementSize::Small: menu.preferredElementSize = UIMenuElementSizeSmall; break;
            case MenuViewIosElementSize::Medium: menu.preferredElementSize = UIMenuElementSizeMedium; break;
            case MenuViewIosElementSize::Large: menu.preferredElementSize = UIMenuElementSizeLarge; break;
            default: break;
        }
    }
}

- (void)updateMenu
{
    if (!_menuButton) return;
    const auto &props = *std::static_pointer_cast<MenuViewProps const>(_props);
    _menuButton.menuOffset = CGPointMake(props.menuOffsetX, props.menuOffsetY);
    _menuButton.alignment = props.menuAlignment;
    _menuButton.enabled = !_disabled;
    _menuButton.userInteractionEnabled = !_disabled;
    if (_disabled || props.menuItems.empty()) {
        _pendingMenu = nil;
        [self close];
        _menuButton.menu = nil;
        return;
    }

    // Zero denotes the root. Only accept earlier parents to prevent cycles.
    MenuLevels levels(props.menuItems.size() + 1);
    for (size_t i = 0; i < props.menuItems.size(); ++i) {
        int parent = props.menuItems[i].parent;
        if (parent >= 0 && (size_t)parent <= i) levels[parent].push_back(i);
    }
    NSMutableDictionary<NSString *, UIMenu *> *submenus = _menuVisible ? [NSMutableDictionary dictionary] : nil;
    NSArray *elements = [self elementsAt:0 levels:levels props:props submenus:submenus];
    UIMenu *menu = [UIMenu menuWithTitle:_menuTitle ?: @"" children:elements];
    applyElementSize(menu, props.iosElementSize);
    if (!_menuVisible) {
        _menuButton.menu = menu;
        [self updatePreview];
    } else {
        // Reassigning UIButton.menu while it is presented resets navigation.
        _pendingMenu = menu;
        [[self activeMenuInteraction] updateVisibleMenuWithBlock:^UIMenu *(UIMenu *visible) {
            // UIKit requests an update for each visible level, including the root.
            UIMenu *updated = submenus[visible.identifier] ?: menu;
            UIMenu *replacement = [UIMenu menuWithTitle:updated.title
                                                   image:updated.image
                                              identifier:visible.identifier
                                                 options:updated.options
                                                children:updated.children];
            if (@available(iOS 15.0, *)) replacement.subtitle = updated.subtitle;
            replacement.accessibilityIdentifier = updated.accessibilityIdentifier;
            replacement.accessibilityLabel = updated.accessibilityLabel;
            replacement.accessibilityHint = updated.accessibilityHint;
            if (@available(iOS 16.0, *)) {
                replacement.preferredElementSize = updated.preferredElementSize;
            }
            return replacement;
        }];
    }
}

- (NSArray<UIMenuElement *> *)elementsAt:(size_t)parent
                                 levels:(const MenuLevels &)levels
                                  props:(const MenuViewProps &)props
                               submenus:(NSMutableDictionary<NSString *, UIMenu *> *)submenus
{
    NSMutableArray<UIMenuElement *> *groups = [NSMutableArray array];
    NSMutableArray<UIMenuElement *> *actions = [NSMutableArray array];
    __weak MenuView *weakSelf = self;

    for (size_t index : levels[parent]) {
        const auto &item = props.menuItems[index];
        if (item.separatorBefore && actions.count) {
            [groups addObject:[UIMenu menuWithTitle:@"" image:nil identifier:nil
                                            options:UIMenuOptionsDisplayInline children:actions]];
            actions = [NSMutableArray array];
        }
        NSString *identifier = @(item.identifier.c_str());
        NSString *title = @(item.title.c_str());
        UIImage *image = item.iconUri.empty() ? nil : _icons[@(item.iconUri.c_str())];
        BOOL custom = image != nil;
        if (!image && !item.iosImage.empty()) image = [UIImage imageNamed:@(item.iosImage.c_str())];
        BOOL hasAsset = image != nil;
        CGFloat size = item.iconSize > 0 ? MIN(48, MAX(12, item.iconSize)) : (custom ? 22 : 0);
        if (image && size && image.size.width > 0 && image.size.height > 0) {
            CGFloat scale = size / (custom ? MIN(image.size.width, image.size.height) : MAX(image.size.width, image.size.height));
            CGSize scaled = CGSizeMake(image.size.width * scale, image.size.height * scale);
            CGSize bounds = custom ? CGSizeMake(size, size) : scaled;
            CGPoint origin = CGPointMake((bounds.width - scaled.width) / 2, (bounds.height - scaled.height) / 2);
            UIGraphicsImageRenderer *renderer = [[UIGraphicsImageRenderer alloc] initWithSize:bounds];
            image = [renderer imageWithActions:^(UIGraphicsImageRendererContext *context) {
                if (custom && item.iconCircular) [[UIBezierPath bezierPathWithOvalInRect:(CGRect){CGPointZero, bounds}] addClip];
                [image drawInRect:(CGRect){origin, scaled}];
            }];
        } else if (!image && !item.iosSymbol.empty()) {
            UIImageSymbolConfiguration *config = size ? [UIImageSymbolConfiguration configurationWithPointSize:size] : nil;
            image = [UIImage systemImageNamed:@(item.iosSymbol.c_str()) withConfiguration:config];
        }
        if (hasAsset) image = [image imageWithRenderingMode:UIImageRenderingModeAlwaysOriginal];
        const auto &tint = !hasAsset && item.tintColor.empty() ? item.color : item.tintColor;
        UIColor *color = [self hexStringToColor:@(tint.c_str())];
        if (color && !custom) image = [image imageWithTintColor:color renderingMode:UIImageRenderingModeAlwaysOriginal];

        UIMenuElement *element;
        NSString *roleHint = nil;
        if (!levels[index + 1].empty() && !item.disabled) {
            NSArray *children = [self elementsAt:index + 1 levels:levels props:props submenus:submenus];
            UIMenu *submenu = [UIMenu menuWithTitle:title image:image identifier:identifier
                                           options:(item.displayInline || item.iosDisplayInline) ? UIMenuOptionsDisplayInline : 0
                                          children:children];
            applyElementSize(submenu, props.iosElementSize);
            submenus[identifier] = submenu;
            element = submenu;
        } else {
            UIAction *action = [UIAction actionWithTitle:title image:image identifier:identifier
                                                 handler:^(__kindof UIAction *action) {
                [weakSelf selectMenuItem:identifier title:title];
            }];
            if (item.destructive) action.attributes |= UIMenuElementAttributesDestructive;
            if (item.disabled) action.attributes |= UIMenuElementAttributesDisabled;
            if (@available(iOS 16.0, *)) {
                if (item.keepOpenOnSelect) action.attributes |= UIMenuElementAttributesKeepsMenuPresented;
            }
            // UIKit draws both kinds of choices with native checkmarks. A
            // menu-wide singleSelection option would also clear checkboxes.
            if (item.role == "radio") {
                roleHint = NSLocalizedString(@"Select one option", @"Radio menu item");
            } else if (item.role == "checkbox") {
                roleHint = NSLocalizedString(@"Toggle this option", @"Checkbox menu item");
            }
            action.state = item.mixed ? UIMenuElementStateMixed :
                (item.checked ? UIMenuElementStateOn : UIMenuElementStateOff);
            element = action;
        }

        if (!item.subtitle.empty()) {
            NSString *subtitle = @(item.subtitle.c_str());
            if (@available(iOS 15.0, *)) {
                element.subtitle = subtitle;
            } else if ([element isKindOfClass:UIAction.class]) {
                ((UIAction *)element).discoverabilityTitle = subtitle;
            }
        }
        element.accessibilityIdentifier = item.testID.empty() ? identifier : @(item.testID.c_str());
        if (!item.accessibilityLabel.empty()) element.accessibilityLabel = @(item.accessibilityLabel.c_str());
        if (!item.accessibilityHint.empty()) {
            NSString *hint = @(item.accessibilityHint.c_str());
            element.accessibilityHint = roleHint ? [NSString stringWithFormat:@"%@. %@", roleHint, hint] : hint;
        } else if (roleHint) {
            element.accessibilityHint = roleHint;
        }
        [actions addObject:element];
    }

    if (!groups.count) return actions;
    [groups addObject:[UIMenu menuWithTitle:@"" image:nil identifier:nil
                                    options:UIMenuOptionsDisplayInline children:actions]];
    return groups;
}

/**
 * The trigger is exposed to VoiceOver as a SINGLE button element. Without this the menu
 * button carries no label at all, and the child content surfaces as plain static text —
 * so VoiceOver never announces that anything here is actionable.
 */
- (void)updateAccessibility
{
    // The HOST VIEW is the accessibility element, not the overlay button. React Native
    // already applies accessibilityLabel/hint to this view with the correct frame, so
    // annotating the button instead produced a duplicate element at a stale position.
    self.isAccessibilityElement = YES;

    UIAccessibilityTraits traits = UIAccessibilityTraitButton;
    if (_disabled) {
        traits |= UIAccessibilityTraitNotEnabled;
    }
    self.accessibilityTraits = traits;

    // One element only: the overlay button must not surface separately.
    _menuButton.isAccessibilityElement = NO;

    // Child content is decorative — this view announces the same text. Hiding it from the
    // tree does not stop the label fallback reading it: RCTRecursiveAccessibilityLabel
    // walks the view hierarchy directly, not the accessibility tree.
    if (_childView) {
        _childView.accessibilityElementsHidden = YES;
    }
}

/**
 * Resolved on demand rather than assigned during updateProps. React Native lays text out
 * asynchronously, so at prop time the child-content fallback is usually still empty — a
 * one-shot assignment left the trigger permanently nameless whenever the app supplied
 * neither an explicit label, a `selectedIdentifier`, nor a `title`.
 */
- (NSString *)accessibilityLabel
{
    if (_accessibilityLabelProp.length > 0) {
        return _accessibilityLabelProp;
    }

    NSString *fromSelection = [self labelFromSelectedItem];
    if (fromSelection.length > 0) {
        return fromSelection;
    }

    if (_menuTitle.length > 0) {
        return _menuTitle;
    }

    // Last resort: RCTViewComponentView already flattens child text for an accessibility
    // element (via RCTRecursiveAccessibilityLabel), so there is nothing to hand-roll here.
    // It must stay LAST — calling super first would let child text beat the selected item.
    return [super accessibilityLabel];
}

/**
 * Resolved on demand for the same reason as the label. Assigning it once left the hint
 * permanently stale, since the guard that stopped it overwriting itself also stopped any
 * later `menuAccessibilityHint` change from ever reaching VoiceOver.
 */
- (NSString *)accessibilityHint
{
    NSString *explicitHint = [super accessibilityHint];
    if (explicitHint.length > 0) {
        return explicitHint;
    }

    if (_menuAccessibilityHint.length > 0) {
        return _menuAccessibilityHint;
    }

    if (_hasPrimaryPress) {
        return NSLocalizedString(@"Double-tap and hold for menu actions", @"Accessibility hint for a long press menu");
    }
    return NSLocalizedString(@"Opens a menu", @"Accessibility hint for a menu trigger");
}

- (BOOL)accessibilityActivate
{
    return _hasPrimaryPress ? [self sendPrimaryPress] : [super accessibilityActivate];
}

- (NSArray<UIAccessibilityCustomAction *> *)accessibilityCustomActions
{
    NSArray *actions = [super accessibilityCustomActions] ?: @[];
    if (!_hasPrimaryPress || _disabled || !_menuButton.menu) return actions;

    // Older versions support VoiceOver's double-tap-and-hold gesture only.
    if (@available(iOS 17.4, *)) {
        __weak MenuView *weakSelf = self;
        UIAccessibilityCustomAction *openMenu = [[UIAccessibilityCustomAction alloc]
            initWithName:NSLocalizedString(@"Open menu", @"Accessibility action for a long press menu")
            actionHandler:^BOOL(UIAccessibilityCustomAction *action) {
                [weakSelf open];
                return YES;
            }];
        return [actions arrayByAddingObject:openMenu];
    }
    return actions;
}

/** The selected item's own accessibilityLabel, falling back to its visible title. */
- (NSString *)labelFromSelectedItem
{
    const auto &props = *std::static_pointer_cast<MenuViewProps const>(_props);
    if (!props.hasSelectedIdentifier) return nil;
    for (const auto &item : props.menuItems) {
        if (item.checked && item.identifier == props.selectedIdentifier) {
            return item.accessibilityLabel.empty() ? @(item.title.c_str()) : @(item.accessibilityLabel.c_str());
        }
    }
    return nil;
}

/** Bounds grown to at least 44pt on each axis, centred. Never affects layout. */
- (CGRect)minimumTouchTargetRect
{
    CGRect bounds = self.bounds;
    CGFloat widthDeficit = MAX(0.0, kMinimumTouchTargetSize - CGRectGetWidth(bounds));
    CGFloat heightDeficit = MAX(0.0, kMinimumTouchTargetSize - CGRectGetHeight(bounds));
    if (widthDeficit == 0.0 && heightDeficit == 0.0) {
        return bounds;
    }
    return CGRectInset(bounds, -widthDeficit / 2.0, -heightDeficit / 2.0);
}

- (BOOL)shouldExpandTouchTarget
{
    return _enforceMinimumTouchTarget && !_disabled && _menuButton != nil;
}

/**
 * Computed on demand rather than assigned, so it can never go stale against a frame that
 * Fabric applies after our prop/layout passes.
 */
- (CGRect)accessibilityFrame
{
    if (![self shouldExpandTouchTarget]) {
        return [super accessibilityFrame];
    }
    return UIAccessibilityConvertFrameToScreenCoordinates([self minimumTouchTargetRect], self);
}

- (void)didMoveToWindow
{
    [super didMoveToWindow];
    // Recycled anchors can reattach with exactly the same bounds.
    if (self.window && !_menuButton) [self setNeedsLayout];
}

- (void)layoutSubviews
{
    [super layoutSubviews];
    // A nonempty host is a valid anchor even if its React content renders no
    // native views. Keep the same button when the first child appears later.
    if (self.window && !_menuButton && !CGRectIsEmpty(self.bounds)) [self setupMenuButton];
    // UIKit controls may resolve direction from the app instead of the React subtree.
    _menuButton.semanticContentAttribute = self.semanticContentAttribute;
    // Re-resolve rather than only re-framing: the child-content fallback depends on text
    // that React Native lays out asynchronously, so at updateProps time it is often still
    // empty and the trigger would keep a nil label.
    [self updateAccessibility];
}

- (BOOL)pointInside:(CGPoint)point withEvent:(UIEvent *)event
{
    if ([super pointInside:point withEvent:event]) {
        return YES;
    }
    if (![self shouldExpandTouchTarget]) {
        return NO;
    }
    return CGRectContainsPoint([self minimumTouchTargetRect], point);
}

- (UIView *)hitTest:(CGPoint)point withEvent:(UIEvent *)event
{
    UIView *hit = [super hitTest:point withEvent:event];
    if (hit != nil && hit != self) {
        return hit;
    }
    // Inside the expanded margin: route to the button so the menu still opens.
    if ([self shouldExpandTouchTarget] && CGRectContainsPoint([self minimumTouchTargetRect], point)) {
        return _menuButton;
    }
    return hit;
}

#pragma mark -

- (void)selectMenuItem:(NSString *)identifier title:(NSString *)title
{
    if (!_disabled) {
        const auto &props = *std::static_pointer_cast<MenuViewProps const>(_props);
        if (props.hapticFeedback == MenuViewHapticFeedback::Selection) {
            [[[UISelectionFeedbackGenerator alloc] init] selectionChanged];
        }
        [self sendMenuSelection:identifier title:title];
    }
}

- (void)sendMenuSelection:(NSString *)identifier title:(NSString *)title
{
    if (_eventEmitter != nullptr) {
        std::dynamic_pointer_cast<const facebook::react::MenuViewEventEmitter>(_eventEmitter)
            ->onMenuSelect(facebook::react::MenuViewEventEmitter::OnMenuSelect{
                .identifier = std::string([identifier UTF8String]),
                .title = std::string([title UTF8String])
            });
    }
}

- (UIColor *)hexStringToColor:(NSString *)hexString
{
    if (!hexString || hexString.length == 0) {
        return nil;
    }

    NSString *cleanString = [hexString stringByReplacingOccurrencesOfString:@"#" withString:@""];
    if (cleanString.length != 6) {
        return nil;
    }

    NSScanner *scanner = [NSScanner scannerWithString:cleanString];
    unsigned hexNumber;
    if (![scanner scanHexInt:&hexNumber]) {
        return nil;
    }

    return [UIColor colorWithRed:((float)((hexNumber & 0xFF0000) >> 16))/255.0
                           green:((float)((hexNumber & 0x00FF00) >> 8))/255.0
                            blue:((float)(hexNumber & 0x0000FF))/255.0
                           alpha:1.0];
}

#pragma mark - Commands

- (void)handleCommand:(const NSString *)commandName args:(const NSArray *)args
{
    RCTMenuViewHandleCommand(self, commandName, args);
}

// The button's menu is presented by UIKit's own context menu interaction (via
// `showsMenuAsPrimaryAction`), not by a target/action we control. Sending control
// events therefore does nothing — `performPrimaryAction` is the only public API
// that triggers the presentation, and it is iOS 17.4+.
- (void)open
{
    if (!_menuButton && self.window) [self layoutIfNeeded];
    if (_disabled || !_menuButton || !_menuButton.menu) {
        return;
    }

    if (@available(iOS 17.4, *)) {
        // Programmatic activation must work even when a short tap is ignored.
        if (_previewInteraction) _menuButton.contextMenuInteractionEnabled = YES;
        _menuButton.showsMenuAsPrimaryAction = YES;
        [_menuButton performPrimaryAction];
        _menuButton.showsMenuAsPrimaryAction = !_longPress;
    } else {
        RCTLogWarn(@"[MenuView] open() requires iOS 17.4 or newer. On older versions the "
                   @"menu can only be opened by tapping it.");
    }
}

- (void)close
{
    [[self activeMenuInteraction] dismissMenu];
}

// UIButton installs a UIContextMenuInteraction of its own once a non-nil `menu`
// is set; that interaction is what owns the presented menu.
- (nullable UIContextMenuInteraction *)activeMenuInteraction
{
    if (_presentingPreview) return _previewInteraction;
    for (id<UIInteraction> interaction in _menuButton.interactions) {
        if (interaction != _previewInteraction && [interaction isKindOfClass:[UIContextMenuInteraction class]]) {
            return (UIContextMenuInteraction *)interaction;
        }
    }
    return nil;
}

@end

Class<RCTComponentViewProtocol> MenuViewCls(void)
{
    return MenuView.class;
}
