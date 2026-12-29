#!/bin/bash
# Rebuild Brogue CE 1.16 with TERMINAL=YES to WASM. Silent. No SDL.
set -euo pipefail
source /tmp/emsdk/emsdk_env.sh

BR=/tmp/ctrl-die-build/BrogueCE-1.16
OUT=/tmp/ctrl-die-build/brogue-wasm
NC=/tmp/ctrl-die-build/wasm-prefix
mkdir -p "$OUT/obj" "$OUT/dist"
cd "$BR"

CFLAGS=(
  -O2
  -std=c99
  -Isrc/brogue
  -Isrc/platform
  -Isrc/variants
  -I"$NC/include"
  -I"$NC/include/ncursesw"
  -DDATADIR=\".\"
  -DBROGUE_CURSES
  -DBROGUE_EXTRA_VERSION=\"\"
)

fail=0
mapfile -t SRCS < <(ls src/brogue/*.c src/variants/*.c src/platform/main.c src/platform/platformdependent.c src/platform/null-platform.c src/platform/curses-platform.c src/platform/term.c external/cJSON/cJSON.c)
for f in "${SRCS[@]}"; do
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

emcc -O2 -c /tmp/ctrl-die-build/clear_stdin.c -o "$OUT/clear_stdin.o"
emcc -O2 -o "$OUT/dist/brogue.js" "$OUT/obj"/*.o "$OUT/clear_stdin.o" \
  -L"$NC/lib" -lncursesw -ltinfow -lm \
  -s FORCE_FILESYSTEM=1 \
  -s ASYNCIFY=1 \
  -s ASYNCIFY_STACK_SIZE=16777216 \
  -s 'ASYNCIFY_IMPORTS=["wasi_snapshot_preview1.fd_read"]' \
  -s ASYNCIFY_ADD=read \
  -lidbfs.js \
  -s ENVIRONMENT=web \
  -s EXIT_RUNTIME=0 \
  -s INVOKE_RUN=0 \
  -s MODULARIZE=1 \
  -s EXPORT_NAME=createBrogue \
  -s EXPORTED_FUNCTIONS=_main,_malloc,_free,_ctrl_die_clear_stdin \
  -s EXPORTED_RUNTIME_METHODS=FS,IDBFS,TTY,Asyncify,ENV,callMain,ccall,HEAPU8 \
  -s ALLOW_MEMORY_GROWTH=1 \
  -s STACK_SIZE=2097152
echo LINK_OK
ls -lh "$OUT/dist"
