#!/bin/sh
# Builds the Qt WebAssembly game host into public/qt/. The output is committed,
# so publishing the site does not need this toolchain.
# Needs Qt 6.8.3 (linux_gcc_64 + wasm_singlethread) and Emscripten 3.1.56.
set -e
cd "$(dirname "$0")"
TOOLS="${QTWASM_HOME:-$(cd ../../.. && pwd)/.cache/qtwasm}"
export EMSDK="$TOOLS/emsdk"
export PATH="$EMSDK/upstream/emscripten:$PATH"
export EM_CONFIG="$EMSDK/.emscripten"
export PATH="$TOOLS/venv/bin:$PATH"
export PYTHONPATH="$(echo "$TOOLS"/venv/lib/python*/site-packages)"
"$TOOLS/qt/6.8.3/wasm_singlethread/bin/qt-cmake" -S . -B "$TOOLS/build" -G Ninja \
    -DCMAKE_BUILD_TYPE=MinSizeRel -DQT_HOST_PATH="$TOOLS/qt/6.8.3/gcc_64" >/dev/null
cmake --build "$TOOLS/build"
cp "$TOOLS/build/c64games.js" "$TOOLS/build/c64games.wasm" "$TOOLS/build/qtloader.js" ../public/qt/
