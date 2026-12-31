#!/usr/bin/env zsh
# Copy mods/, layouts/, themes/ and backgrounds/ into the Herdr home. --watch re-copies on every save.
set -u
repo="${0:A:h}"
dest="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
dirs=(mods layouts themes backgrounds)

copy_all() {
  local d f rel
  for d in $dirs; do
    [[ -d $repo/$d ]] || continue
    for f in $repo/$d/**/*(.N); do
      rel="${f#$repo/}"
      if [[ ! -e $dest/$rel ]] || ! cmp -s "$f" "$dest/$rel"; then
        mkdir -p "${dest}/${rel:h}" && cp -f "$f" "$dest/$rel" && print "copied $rel"
      fi
    done
  done
}

copy_all
[[ ${1:-} == --watch ]] || exit 0

print "watching $repo (ctrl-c to stop)"
if (( $+commands[inotifywait] )); then
  inotifywait -m -r -q -e close_write,moved_to,create ${dirs:+$repo/$^dirs} 2>/dev/null |
    while read -r _; do
      sleep 0.2
      copy_all
    done
else
  print "inotifywait not found: polling every 1s"
  while true; do copy_all; sleep 1; done
fi
