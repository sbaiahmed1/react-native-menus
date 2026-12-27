# React Native Menus website

## Open the playground

[Website](https://sbaiahmed1.github.io/react-native-menus/) · [Docs](https://sbaiahmed1.github.io/react-native-menus/docs/) · [Playground](https://sbaiahmed1.github.io/react-native-menus/playground/) · [LLM docs](https://sbaiahmed1.github.io/react-native-menus/llms.txt)

**Web** renders this repository’s `MenuView` through React Native Web. Choose a preset and click the trigger or press Enter. The iOS and Android previews are simulations. The [example app](../example/README.md#running) runs on all three platforms.

Try **People** and search for `renee`, `product` or `mobile` to match a name, team or keyword. Edit the image shape under **Menu items**. **Directory** uses JSONPlaceholder for online search. Change the minimum length and debounce delay, choose **Open from state**, select **Search** and type `ervin`. **Tap & hold** lets you edit the title and body of a message preview. Choose **Copy code** to use the current settings in your app.

## Editing

Run `yarn` at the repository root to install React, React DOM, and React Native Web. Then run `npm ci --prefix website` and `npm run build --prefix website`. Open `website/index.html` in your browser or run `python3 -m http.server 8080 --bind 127.0.0.1 --directory website` and visit [the local playground](http://127.0.0.1:8080/playground/). The build reads the browser source export from the root package, the README, and the native recordings in `docs/menu-interactions/`.

- Edit the landing page and playground markup in `src/home.html` and `src/playground.html`.
- Edit live web examples in `src/web.jsx`. The build aliases `react-native` to `react-native-web`.
- Edit navigation and the documentation template in `src/build.mjs`.
- Edit styles and interaction handlers in `assets/`. The build generates `assets/menu-web.js`, the three HTML pages, both GIFs and `llms.txt`. Regenerate these files after changing the package or README.

## Browser checks

Run `yarn playwright install chromium` from the repository root, then `npm test --prefix website`. The checks build the site locally, exercise all three pages in light and dark themes, and test desktop and mobile layouts.

## Deployment

The [Deploy website workflow](../.github/workflows/deploy-website.yml) builds and publishes the static files to GitHub Pages on pushes to `main` that change the site, package source, README, recordings, or build inputs. To redeploy manually, run **Deploy website** from GitHub Actions on `main`. Generated files stay out of version control.
