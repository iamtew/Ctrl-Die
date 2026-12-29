#!/bin/bash
# Rebuild vanilla NetHack 5.0.1 with win/tty to WASM.
set -euo pipefail
source /tmp/emsdk/emsdk_env.sh

NH=/tmp/ctrl-die-build/NetHack-5.0.1
OUT=/tmp/ctrl-die-build/nethack-wasm
NC=/tmp/ctrl-die-build/wasm-prefix
mkdir -p "$OUT/obj"
cd "$NH/src"

CFLAGS=(
  -O2
  -I../include
  -I../nhlua/lua/src
  -I"$NC/include"
  -I"$NC/include/ncursesw"
  -DDLB
  -DHACKDIR=\"/nh\"
  -DDEFAULT_WINDOW_SYS=\"tty\"
  -DSYSCF
  -DSYSCF_FILE=\"/nh/sysconf\"
  -DSECURE
  -DTIMED_DELAY
  -DDUMPLOG
  -DCONFIG_ERROR_SECURE=FALSE
  -DNOMAIL
  -DNO_SIGNAL
  -DNOSUSPEND
  -D_DEFAULT_SOURCE
  -D_XOPEN_SOURCE=600
  -DCURSES_UNICODE
  -DGNU_LIBC
)

SRCS="allmain.c alloc.c apply.c artifact.c attrib.c ball.c bones.c botl.c calendar.c cfgfiles.c cmd.c coloratt.c dbridge.c decl.c detect.c dig.c display.c dlb.c do.c do_name.c do_wear.c dog.c dogmove.c dokick.c dothrow.c drawing.c dungeon.c earlyarg.c eat.c end.c engrave.c exper.c explode.c extralev.c files.c fountain.c getpos.c glyphs.c hack.c hackperm.c iactions.c insight.c invent.c isaac64.c light.c lock.c mail.c makemon.c mcastu.c mdlib.c mhitm.c mhitu.c minion.c mklev.c mkmap.c mkmaze.c mkobj.c mkroom.c mon.c mondata.c monmove.c monst.c mplayer.c mthrowu.c muse.c music.c nhlua.c nhlsel.c nhlobj.c nhmd4.c objects.c o_init.c objnam.c options.c pager.c pickup.c pline.c polyself.c potion.c pray.c priest.c quest.c questpgr.c read.c rect.c region.c report.c restore.c revision.c rip.c rnd.c role.c rumors.c save.c selvar.c sfbase.c sfstruct.c shk.c shknam.c sit.c sounds.c sp_lev.c spell.c stairs.c symbols.c sys.c steal.c steed.c strutil.c teleport.c timeout.c topten.c track.c trap.c u_init.c uhitm.c utf8map.c vault.c vision.c weapon.c were.c wield.c windows.c wizard.c wizcmds.c worm.c worn.c write.c zap.c version.c date.c hacklib.c"

fail=0
for f in $SRCS; do
  if ! emcc "${CFLAGS[@]}" -c "$f" -o "$OUT/obj/${f%.c}.o"; then
    echo "FAIL $f"
    fail=1
  fi
done

extra=(
  ../sys/share/posixregex.c
  ../sys/share/ioctl.c
  ../sys/share/unixtty.c
  ../sys/unix/unixmain.c
  ../sys/unix/unixunix.c
  ../sys/unix/unixres.c
  ../win/tty/getline.c
  ../win/tty/termcap.c
  ../win/tty/topl.c
  ../win/tty/wintty.c
)
for f in "${extra[@]}"; do
  base=$(basename "$f" .c)
  if ! emcc "${CFLAGS[@]}" -c "$f" -o "$OUT/obj/${base}.o"; then
    echo "FAIL $f"
    fail=1
  fi
done

echo COMPILE_FAIL=$fail
ls "$OUT/obj" | wc -l
exit $fail
