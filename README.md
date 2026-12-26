# GIPHY Search

![Abstract shark](./workspaces/web/src/abstract-shark.gif)

Search for GIFs in a jiffy — or a giffy!

## Getting started

Use the Node.js version in [`.node-version`](.node-version) and run `npm ci` at the repository root. On Render, leave `NODE_VERSION` unset so the service uses the repository pin.

The API uses its own TypeScript 7.1 compiler to infer response types from [the GIPHY schema](workspaces/api/src/schemas/giphy-search.schema.json). Run `npm run build` in a trusted checkout to enable the SchemaOnce content mapper. The web workspace and ESLint use the root compiler.

### Environment variables

Ensure you add `.env` files to each workspace, using the appropriate `.env.template` file as a base:

```sh
for dir in workspaces/*; do (cd "${dir}" && cp -n .env.template .env); done
```

### Build

```sh
npm run build
```

### Lint

```sh
npm run lint
```

### Test

```sh
npm run test
```

### Develop

```sh
npm run develop
```
