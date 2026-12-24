# sheets.sh <outdir> <cols> <routes>: phone and desktop screenshots side by side, as contact sheets
o=$1; c=$2; r=$3; l=${4:-en}; th=${5:-light}; rm -rf $o; mkdir -p $o
node e2e/shots.mjs $o $r phone $l $th & node e2e/shots.mjs $o $r desk $l $th & wait
for s in phone desk; do montage $o/$s-*.png -tile ${c}x -gravity north -geometry +10+10 -background '#888' $o/_$s.png; identify -format "$s %wx%h\n" $o/_$s.png; done
