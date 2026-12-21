# Classic glTF decoder resources
These unmodified browser resources are served with the Classic game to avoid relying on CDN requests from workers.
- `babylon.ktx2Decoder.js` and `meshopt_decoder.js`: [Babylon.js 9.39.0 CDN distribution](https://cdn.babylonjs.com/v9.39.0/). Babylon.js is Apache-2.0; meshoptimizer is MIT (Copyright Arseny Kapoulkine).
- `uastc_*.wasm` and `msc_basis_transcoder.*`: [Babylon KTX2 transcoder distribution 1](https://github.com/BabylonJS/Babylon.js/tree/master/packages/dev/ktx2decoder), with Basis Universal by Binomial LLC (Apache-2.0).
- `zstddec.wasm`: Babylon.js Zstandard decoder CDN resource; Zstandard by Meta Platforms, Inc. and affiliates (BSD-3-Clause option).
- Exact artifact hashes are in SHA256SUMS. These decoders are only loaded when a compressed model needs them.
