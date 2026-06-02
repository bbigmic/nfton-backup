# NFTon

A layer-based NFT collection generator — UI consistent with **SafeTon / Moonpad** (moonpad-ai).

## Features

- Default layers: `backgrounds`, `skins`
- Add any extra layers (e.g. `face_patterns`, `clothes`, `hairs`)
- Full Cartesian product (e.g. 3×3×3×3×3 = **243** unique images)
- In-browser compositing (Canvas) and download as a **ZIP** package
- Package contents: `images/`, `metadata.json`, `collection.json`, `README.txt`

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Tips

- Use PNGs with a transparent background for any non-background layer.
- Layer order = draw order (the first layer is the bottom).
- Generation limit: 20,000 NFTs per download (browser safety cap).
