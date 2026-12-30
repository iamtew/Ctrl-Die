/* Ctrl-Die 2048. Silent TTY game. Original rewrite for this site.
 * Studied plibither8/2048.cpp (MIT) for the terminal shape: 4x4 board,
 * hjkl and arrows, save and resume. Did not copy that code.
 * Ctrl-Die is SPL-1.0. See LICENSE at the repo root. */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>
#include <termios.h>

#define SIZE 4
#define SAVE_NAME "2048.save"
#define WIN_TILE 2048

enum { MOVE_LEFT, MOVE_DOWN, MOVE_UP, MOVE_RIGHT };

struct game {
  int tile[SIZE][SIZE];
  int score;
  int best;
  int moves;
  int won;
  int over;
};

#ifndef TEST_2048
static struct termios saved_tio;
static int raw_on;
#endif

#ifndef TEST_2048
static int
tile_sgr(int value)
{
  /* 16-color SGR. Empty cells stay default. */
  switch (value) {
  case 2: return 37;
  case 4: return 36;
  case 8: return 32;
  case 16: return 33;
  case 32: return 35;
  case 64: return 31;
  case 128: return 93;
  case 256: return 96;
  case 512: return 92;
  case 1024: return 95;
  case 2048: return 97;
  default: return 97;
  }
}
#endif

static void
copy_row(const struct game *g, int dir, int index, int out[SIZE])
{
  int i;
  for (i = 0; i < SIZE; i++) {
    if (dir == MOVE_LEFT) out[i] = g->tile[index][i];
    else if (dir == MOVE_RIGHT) out[i] = g->tile[index][SIZE - 1 - i];
    else if (dir == MOVE_UP) out[i] = g->tile[i][index];
    else out[i] = g->tile[SIZE - 1 - i][index];
  }
}

static void
write_row(struct game *g, int dir, int index, const int in[SIZE])
{
  int i;
  for (i = 0; i < SIZE; i++) {
    if (dir == MOVE_LEFT) g->tile[index][i] = in[i];
    else if (dir == MOVE_RIGHT) g->tile[index][SIZE - 1 - i] = in[i];
    else if (dir == MOVE_UP) g->tile[i][index] = in[i];
    else g->tile[SIZE - 1 - i][index] = in[i];
  }
}

/* Slide one line toward index 0. Equal neighbors merge once. */
static int
slide_line(int line[SIZE], int *gained)
{
  int packed[SIZE];
  int merged[SIZE];
  int n = 0;
  int i;
  int changed = 0;

  for (i = 0; i < SIZE; i++) packed[i] = 0;
  for (i = 0; i < SIZE; i++) {
    if (line[i]) packed[n++] = line[i];
  }
  for (i = 0; i < SIZE; i++) merged[i] = 0;
  n = 0;
  for (i = 0; i < SIZE && packed[i]; ) {
    if (i + 1 < SIZE && packed[i + 1] && packed[i] == packed[i + 1]) {
      merged[n] = packed[i] * 2;
      *gained += merged[n];
      n++;
      i += 2;
    } else {
      merged[n++] = packed[i];
      i++;
    }
  }
  for (i = 0; i < SIZE; i++) {
    if (line[i] != merged[i]) changed = 1;
    line[i] = merged[i];
  }
  return changed;
}

static int
apply_move(struct game *g, int dir)
{
  int i;
  int line[SIZE];
  int gained = 0;
  int moved = 0;

  for (i = 0; i < SIZE; i++) {
    copy_row(g, dir, i, line);
    if (slide_line(line, &gained)) moved = 1;
    write_row(g, dir, i, line);
  }
  if (!moved) return 0;
  g->score += gained;
  if (g->score > g->best) g->best = g->score;
  g->moves++;
  return 1;
}

static int
empty_count(const struct game *g)
{
  int r, c, n = 0;
  for (r = 0; r < SIZE; r++) {
    for (c = 0; c < SIZE; c++) {
      if (!g->tile[r][c]) n++;
    }
  }
  return n;
}

#ifndef TEST_2048
static void
spawn_tile(struct game *g)
{
  int n = empty_count(g);
  int pick;
  int r, c;
  if (!n) return;
  pick = rand() % n;
  for (r = 0; r < SIZE; r++) {
    for (c = 0; c < SIZE; c++) {
      if (g->tile[r][c]) continue;
      if (pick == 0) {
        /* Classic 2048: a new tile is 2 nine times out of ten. */
        g->tile[r][c] = (rand() % 10 == 0) ? 4 : 2;
        return;
      }
      pick--;
    }
  }
}
#endif

#ifndef TEST_2048
static int
has_tile(const struct game *g, int value)
{
  int r, c;
  for (r = 0; r < SIZE; r++) {
    for (c = 0; c < SIZE; c++) {
      if (g->tile[r][c] == value) return 1;
    }
  }
  return 0;
}
#endif

static int
can_move(const struct game *g)
{
  int r, c;
  if (empty_count(g)) return 1;
  for (r = 0; r < SIZE; r++) {
    for (c = 0; c < SIZE; c++) {
      if (c + 1 < SIZE && g->tile[r][c] == g->tile[r][c + 1]) return 1;
      if (r + 1 < SIZE && g->tile[r][c] == g->tile[r + 1][c]) return 1;
    }
  }
  return 0;
}

#ifndef TEST_2048
static void
new_game(struct game *g)
{
  int best = g->best;
  memset(g, 0, sizeof(*g));
  g->best = best;
  spawn_tile(g);
  spawn_tile(g);
}
#endif

#ifndef TEST_2048
static int
load_game(struct game *g)
{
  FILE *fp;
  int r, c;
  int score, best, moves, won, over;
  int tile[SIZE][SIZE];

  fp = fopen(SAVE_NAME, "r");
  if (!fp) return 0;
  if (fscanf(fp, "2048 1 %d %d %d %d %d", &score, &best, &moves, &won, &over) != 5) {
    fclose(fp);
    return 0;
  }
  for (r = 0; r < SIZE; r++) {
    for (c = 0; c < SIZE; c++) {
      if (fscanf(fp, "%d", &tile[r][c]) != 1) {
        fclose(fp);
        return 0;
      }
    }
  }
  fclose(fp);
  memset(g, 0, sizeof(*g));
  g->score = score;
  g->best = best;
  g->moves = moves;
  g->won = won;
  g->over = over;
  memcpy(g->tile, tile, sizeof(tile));
  return 1;
}
#endif

#ifndef TEST_2048
static int
save_game(const struct game *g)
{
  FILE *fp;
  int r, c;
  fp = fopen(SAVE_NAME, "w");
  if (!fp) return 0;
  fprintf(fp, "2048 1 %d %d %d %d %d\n", g->score, g->best, g->moves, g->won, g->over);
  for (r = 0; r < SIZE; r++) {
    for (c = 0; c < SIZE; c++) {
      fprintf(fp, "%d%c", g->tile[r][c], c + 1 == SIZE ? '\n' : ' ');
    }
  }
  fclose(fp);
  return 1;
}
#endif

#ifndef TEST_2048
static void
draw_cell(int value)
{
  if (!value) {
    printf("      ");
    return;
  }
  printf("\x1b[1;%dm%6d\x1b[0m", tile_sgr(value), value);
}

static void
draw(const struct game *g)
{
  int r, c;
  printf("\x1b[2J\x1b[H\x1b[?25l");
  printf("  2048\n");
  printf("  SCORE  %d    BEST  %d    MOVES  %d\n\n", g->score, g->best, g->moves);
  printf("  ┌──────┬──────┬──────┬──────┐\n");
  for (r = 0; r < SIZE; r++) {
    printf("  │");
    for (c = 0; c < SIZE; c++) {
      draw_cell(g->tile[r][c]);
      printf("│");
    }
    printf("\n");
    if (r + 1 < SIZE) printf("  ├──────┼──────┼──────┼──────┤\n");
  }
  printf("  └──────┴──────┴──────┴──────┘\n\n");
  if (g->over) printf("  No moves left.\n");
  else if (g->won) printf("  You made 2048. Keep going, or q to leave.\n");
  printf("  h j k l  ← ↓ ↑ →     move\n");
  printf("  s                    save\n");
  printf("  r                    new game\n");
  printf("  q                    quit\n");
  fflush(stdout);
}
#endif

#ifndef TEST_2048
static void
raw_mode(void)
{
  struct termios t;
  if (!isatty(STDIN_FILENO)) return;
  if (tcgetattr(STDIN_FILENO, &saved_tio) != 0) return;
  t = saved_tio;
  t.c_lflag &= ~(ICANON | ECHO);
  t.c_cc[VMIN] = 1;
  t.c_cc[VTIME] = 0;
  tcsetattr(STDIN_FILENO, TCSANOW, &t);
  raw_on = 1;
}

static void
cooked_mode(void)
{
  if (!raw_on) return;
  tcsetattr(STDIN_FILENO, TCSANOW, &saved_tio);
  raw_on = 0;
}

/* One key. Arrow keys arrive as CSI or SS3. Home halt sends EOF or EOT. */
static int
read_key(void)
{
  int c = getchar();
  int a, b;
  if (c == EOF || c == 4) return -1;
  if (c != 27) return c;
  a = getchar();
  if (a == EOF || a == 4) return -1;
  if (a != '[' && a != 'O') return 27;
  b = getchar();
  if (b == EOF || b == 4) return -1;
  if (b == 'A') return 'k';
  if (b == 'B') return 'j';
  if (b == 'C') return 'l';
  if (b == 'D') return 'h';
  return 0;
}
#endif

#ifndef TEST_2048
int
main(void)
{
  struct game g;
  int key;
  int dir;

  srand((unsigned)time(NULL) ^ (unsigned)getpid());
  memset(&g, 0, sizeof(g));
  /* Resume the last save when one is there. Leave the file in place. */
  if (!load_game(&g)) new_game(&g);

  raw_mode();
  draw(&g);

  for (;;) {
    key = read_key();
    if (key < 0) break;
    if (key == 'q' || key == 'Q') break;
    if (key == 's' || key == 'S') {
      save_game(&g);
      break;
    }
    if (key == 'r' || key == 'R') {
      new_game(&g);
      draw(&g);
      continue;
    }
    if (g.over) continue;
    dir = -1;
    if (key == 'h' || key == 'H' || key == 'a' || key == 'A') dir = MOVE_LEFT;
    else if (key == 'j' || key == 'J') dir = MOVE_DOWN;
    else if (key == 'k' || key == 'K') dir = MOVE_UP;
    else if (key == 'l' || key == 'L' || key == 'd' || key == 'D') dir = MOVE_RIGHT;
    /* w/s would clash with save. Arrows and hjkl cover up and down. */
    if (dir < 0) continue;
    if (!apply_move(&g, dir)) continue;
    spawn_tile(&g);
    if (!g.won && has_tile(&g, WIN_TILE)) g.won = 1;
    if (!can_move(&g)) g.over = 1;
    draw(&g);
  }

  cooked_mode();
  printf("\x1b[?25h\x1b[0m\n");
  fflush(stdout);
  return 0;
}
#else
static int
fail(const char *msg)
{
  fprintf(stderr, "FAIL %s\n", msg);
  return 1;
}

int
main(void)
{
  struct game g;
  int gained = 0;
  int line[SIZE];

  memset(&g, 0, sizeof(g));
  line[0] = 2; line[1] = 2; line[2] = 0; line[3] = 0;
  if (!slide_line(line, &gained) || line[0] != 4 || line[1] || gained != 4)
    return fail("merge pair");

  gained = 0;
  line[0] = 2; line[1] = 2; line[2] = 2; line[3] = 2;
  slide_line(line, &gained);
  if (line[0] != 4 || line[1] != 4 || line[2] || line[3] || gained != 8)
    return fail("merge twice, not thrice");

  memset(&g, 0, sizeof(g));
  g.tile[0][0] = 2;
  g.tile[0][1] = 2;
  g.tile[1][0] = 4;
  if (!apply_move(&g, MOVE_LEFT) || g.tile[0][0] != 4 || g.tile[0][1] || g.score != 4)
    return fail("move left");
  if (apply_move(&g, MOVE_LEFT))
    return fail("blocked left");

  memset(&g, 0, sizeof(g));
  g.tile[0][3] = 2;
  g.tile[1][3] = 2;
  if (!apply_move(&g, MOVE_DOWN) || g.tile[3][3] != 4 || g.tile[2][3] || g.score != 4)
    return fail("move down");

  memset(&g, 0, sizeof(g));
  g.tile[0][0] = 2; g.tile[0][1] = 4; g.tile[0][2] = 8; g.tile[0][3] = 16;
  g.tile[1][0] = 32; g.tile[1][1] = 64; g.tile[1][2] = 128; g.tile[1][3] = 256;
  g.tile[2][0] = 512; g.tile[2][1] = 1024; g.tile[2][2] = 2; g.tile[2][3] = 4;
  g.tile[3][0] = 8; g.tile[3][1] = 16; g.tile[3][2] = 32; g.tile[3][3] = 64;
  if (can_move(&g))
    return fail("full board with no merge");

  printf("ok\n");
  return 0;
}
#endif
