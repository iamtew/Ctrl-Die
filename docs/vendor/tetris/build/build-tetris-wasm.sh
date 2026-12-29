#!/bin/bash
# Rebuild brenns10/tetris to silent ncurses WASM. No SDL, no audio.
set -euo pipefail
source /tmp/emsdk/emsdk_env.sh

TR=/tmp/ctrl-die-build/tetris
OUT=/tmp/ctrl-die-build/tetris-wasm
NC=/tmp/ctrl-die-build/wasm-prefix
HERE=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$OUT/obj" "$OUT/dist"
cd "$TR"

CFLAGS=(
  -O2
  -std=c99
  -Isrc
  -I"$NC/include"
  -I"$NC/include/ncursesw"
)

fail=0
for f in src/main.c src/tetris.c src/util.c; do
  base=$(basename "$f" .c)
  if ! emcc "${CFLAGS[@]}" -c "$f" -o "$OUT/obj/${base}.o"; then
    echo "FAIL $f"
    fail=1
  fi
done
echo COMPILE_FAIL=$fail
if [ "$fail" -ne 0 ]; then
  exit 1
fi

emcc -O2 -c "$HERE/clear_stdin.c" -o "$OUT/clear_stdin.o"
emcc -O2 -o "$OUT/dist/tetris.js" "$OUT/obj"/*.o "$OUT/clear_stdin.o" \
  -L"$NC/lib" -lncursesw -lm \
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
  -s EXPORT_NAME=createTetris \
  -s EXPORTED_FUNCTIONS=_main,_malloc,_free,_ctrl_die_clear_stdin \
  -s EXPORTED_RUNTIME_METHODS=FS,IDBFS,TTY,Asyncify,ENV,callMain,ccall,HEAPU8 \
  -s ALLOW_MEMORY_GROWTH=1 \
  -s STACK_SIZE=1048576
echo LINK_OK
ls -lh "$OUT/dist"
