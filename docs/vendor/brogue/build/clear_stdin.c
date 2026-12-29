#include <stdio.h>

/* musl marks stdin EOF when an Asyncify unwind makes fd_read return 0.
 * The rewind then delivers the real keys, but the EOF flag stays set.
 * Clear it after a successful TTY read so the next getchar can block. */
void
ctrl_die_clear_stdin(void)
{
    clearerr(stdin);
}
