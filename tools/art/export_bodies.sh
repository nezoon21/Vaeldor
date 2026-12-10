#!/bin/zsh
# Eksport wszystkich ciał bohatera (6 ras x 2 płcie x 3 budowy) do assets/gear/<rasa>[_f][_slim|_heavy]/ (równolegle).
# Najpierw korzeń (człowiek, mężczyzna, zwykła budowa: python3 export_gear.py), potem: zsh export_bodies.sh [liczba_procesów]
cd "$(dirname "$0")"
P=${1:-7}
for r in human elar durg mirri gharn gnurk; do for s in m f; do for b in n slim heavy; do
  [[ $r == human && $s == m && $b == n ]] && continue
  echo "$r $s $b"
done; done; done | xargs -P $P -n 3 sh -c 'B=$2; [ "$B" = n ] && B=; RACE=$0 SEX=$1 BUILD=$B python3 export_gear.py > /dev/null 2>&1 && echo ok $0 $1 $2 || echo FAIL $0 $1 $2'
