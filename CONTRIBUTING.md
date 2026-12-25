# Contributing

Contributions are always welcome, no matter how large or small!

We want this community to be friendly and respectful to each other. Please follow it in all your interactions with the project. Before contributing, please read the [code of conduct](./CODE_OF_CONDUCT.md).

## Development workflow

This project is a monorepo managed using [Yarn workspaces](https://yarnpkg.com/features/workspaces). It contains the following packages:

- The library package in the root directory.
- An example app in the `example/` directory.

To get started with the project, make sure you have the correct version of [Node.js](https://nodejs.org/) installed. See the [`.nvmrc`](./.nvmrc) file for the version used in this project.

Run `yarn` in the root directory to install the required dependencies for each package:

```sh
yarn
```

> Since the project relies on Yarn workspaces, you cannot use [`npm`](https://github.com/npm/cli) for development without manually migrating.

The [example app](/example/) demonstrates usage of the library. You need to run it to test any changes you make.

It is configured to use the local version of the library, so any changes you make to the library's source code will be reflected in the example app. Changes to the library's JavaScript code will be reflected in the example app without a rebuild, but native code changes will require a rebuild of the example app.

If you want to use Android Studio or Xcode to edit the native code, you can open the `example/android` or `example/ios` directories respectively in those editors. To edit the Objective-C or Swift files, open `example/ios/MenuExample.xcworkspace` in Xcode and find the source files at `Pods > Development Pods > react-native-menus`.

To edit the Java or Kotlin files, open `example/android` in Android studio and find the source files at `react-native-menus` under `Android`.

You can use various commands from the root directory to work with the project.

To start the packager:

```sh
yarn example start
```

To run the example app on Android:

```sh
yarn example android
```

To run the example app on iOS:

```sh
yarn example ios
```

To confirm that the app is running with the new architecture, you can check the Metro logs for a message like this:

```sh
Running "MenuExample" with {"fabric":true,"initialProps":{"concurrentRoot":true},"rootTag":1}
```

Note the `"fabric":true` and `"concurrentRoot":true` properties.

Make sure your code passes TypeScript and ESLint. Run the following to verify:

```sh
yarn typecheck
yarn lint
```

To fix formatting errors, run the following:

```sh
yarn lint --fix
```

Remember to add tests for your change if possible. Run the unit tests by:

```sh
yarn test
```

### Commit message convention

We follow the [conventional commits specification](https://www.conventionalcommits.org/en) for our commit messages:

- `fix`: bug fixes, e.g. fix crash due to deprecated method.
- `feat`: new features, e.g. add new method to the module.
- `refactor`: code refactor, e.g. migrate from class components to hooks.
- `docs`: changes into documentation, e.g. add usage example for the module.
- `test`: adding or updating tests, e.g. add integration tests using detox.
- `chore`: tooling changes, e.g. change CI config.

Our pre-commit hooks verify that your commit message matches this format when committing.

### Linting and tests

[ESLint](https://eslint.org/), [Prettier](https://prettier.io/), [TypeScript](https://www.typescriptlang.org/)

We use [TypeScript](https://www.typescriptlang.org/) for type checking, [ESLint](https://eslint.org/) with [Prettier](https://prettier.io/) for linting and formatting the code, and [Jest](https://jestjs.io/) for testing.

Our pre-commit hooks verify that the linter and tests pass when committing.

### Publishing to npm

Push a branch named `release/<version>` **only when ready to publish**. Creating
the remote branch triggers [Release](.github/workflows/release.yml) immediately.
Start from the latest main with the previous release commit merged in. Leave
the version and changelog edits to the workflow.

| Branch | npm version | npm tag |
| --- | --- | --- |
| `release/1.2.3` | `1.2.3` | `latest` |
| `release/1.3.0-beta.1` | `1.3.0-beta.1` | `beta` |
| `release/v1.3.0-rc.2` | `1.3.0-rc.2` | `rc` |

After lint, type checks, tests and a build, release-it updates `package.json`
and `CHANGELOG.md` from conventional commits. Stable notes cover changes since
the last stable tag. The workflow pushes the release commit and tag together,
publishes through npm trusted publishing, then creates the GitHub release.
For stable releases, release-it also updates the npm link in the packaged README.
Once npm reports the expected version and Git commit on its channel, the
workflow merges the tagged commit into `main`. It fast-forwards when possible
and deletes the remote release branch only if it still points at the published
commit. Later branch commits are excluded from the merge and keep the branch
from being deleted. The Git tag and GitHub release remain available.
Stable releases trigger a Pages deployment. Prereleases update the package
version and changelog while keeping the README and website on npm's `latest`.

If registry propagation times out or main moves during the push, rerun the
failed job. For conflicts, merge the existing tag into main manually, resolve
the conflicts, then rerun the failed job. Do not move the tag or republish.

For a retry, select the same branch under **Actions → Release → Run workflow**.
Manual runs default to a preview. Uncheck **dry-run** to publish. If the tag
already exists, publishing requires the branch to still point at that tag.
Published versions cannot be overwritten. Use a new version branch for changes.

The npm trusted publisher must match `sbaiahmed1/react-native-menus`,
`release.yml` and the GitHub environment `npm`, restricted to `release/*`
branches. No npm token is needed.

### Scripts

The `package.json` file contains various scripts for common tasks:

- `yarn`: setup project by installing dependencies.
- `yarn typecheck`: type-check files with TypeScript.
- Run `yarn prepare && yarn test:types` to check the built package in a [consumer app](e2e/consumer/menu.tsx) with both standard and strict React Native types.
- `yarn lint`: lint files with ESLint.
- `yarn test`: run unit tests with Jest.
- `yarn example start`: start the Metro server for the example app.
- `yarn example prebuild`: regenerate the example's native projects from `example/app.json`.
- `yarn example android`: build and run the example app on Android.
- `yarn example ios`: build and run the example app on iOS.

The example app is an [Expo](https://docs.expo.dev/) app that uses [continuous native
generation](https://docs.expo.dev/workflow/continuous-native-generation/): `example/ios` and
`example/android` are **not** checked into git, and are created on demand by `expo prebuild`.
`yarn example ios` / `yarn example android` run prebuild for you, so you only need
`yarn example prebuild` directly when you want to regenerate the native projects from scratch.

Because this library ships custom Fabric native code, the example **cannot run in Expo Go** — it
needs a development build, which is what `yarn example ios` / `yarn example android` produce.

### Sending a pull request

> **Working on your first pull request?** You can learn how from this _free_ series: [How to Contribute to an Open Source Project on GitHub](https://app.egghead.io/playlists/how-to-contribute-to-an-open-source-project-on-github).

When you're sending a pull request:

- Prefer small pull requests focused on one change.
- Verify that linters and tests are passing.
- Review the documentation to make sure it looks good.
- Follow the pull request template when opening a pull request.
- For pull requests that change the API or implementation, discuss with maintainers first by opening an issue.
