#!/bin/bash
# Rebuild Ctrl-Die 2048 to silent TTY WASM. No audio. No ncurses.
set -euo pipefail
source /tmp/emsdk/emsdk_env.sh

SRC=/tmp/ctrl-die-build/2048
OUT=/tmp/ctrl-die-build/2048-wasm
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$OUT/obj" "$OUT/dist"
cd "$SRC"

emcc -O2 -std=c99 -c src/2048.c -o "$OUT/obj/2048.o"
emcc -O2 -c "$HERE/clear_stdin.c" -o "$OUT/clear_stdin.o"
emcc -O2 -o "$OUT/dist/2048.js" "$OUT/obj/2048.o" "$OUT/clear_stdin.o" \
  -s FORCE_FILESYSTEM=1 \
  -s ASYNCIFY=1 \
  -s ASYNCIFY_STACK_SIZE=8388608 \
  -s 'ASYNCIFY_IMPORTS=["wasi_snapshot_preview1.fd_read"]' \
  -s ASYNCIFY_ADD=read \
  -lidbfs.js \
  -s ENVIRONMENT=web \
  -s EXIT_RUNTIME=0 \
  -s INVOKE_RUN=0 \
  -s MODULARIZE=1 \
  -s EXPORT_NAME=create2048 \
  -s EXPORTED_FUNCTIONS=_main,_malloc,_free,_ctrl_die_clear_stdin \
  -s EXPORTED_RUNTIME_METHODS=FS,IDBFS,TTY,Asyncify,ENV,callMain,ccall,HEAPU8 \
  -s ALLOW_MEMORY_GROWTH=1 \
  -s STACK_SIZE=1048576
echo LINK_OK
ls -lh "$OUT/dist"
