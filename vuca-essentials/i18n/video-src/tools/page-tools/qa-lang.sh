#!/bin/bash
# qa-lang.sh <lang> [skiptest]: full check of one built language page; writes i18n/qa-<lang>.txt
S=/tmp/claude-0/s/718621499400/scratchpad; cd $S; export NODE_PATH=$S/node_modules:$(npm root -g)
L=$1; F=$L.html; [ "$L" = en ] && F=index.html; O=$S/i18n/qa-$L.txt; : > $O
if [ -z "$2" ] && [ "$L" != en ]; then echo "== run-through" >> $O; timeout 420 node i18n/tools/lang-test.js $L > i18n/test-$L.txt 2>&1; grep -h "FAIL\|^      \|: [0-9]*/[0-9]*$" i18n/test-$L.txt | cut -c1-900 >> $O; fi
echo "== accessibility (1440, 320, reduced motion)" >> $O
timeout 400 node /home/user/entegris/skills/entegris-course-builder/tools/a11y-audit.js http://localhost:8770/vuca-essentials/$F 2>&1 | tail -12 | cut -c1-600 >> $O
echo "== phone width 375" >> $O
timeout 300 node i18n/tools/shots.js $F $S/i18n/shots/$L-375 375 760 0,3,7,12,16,20 2>&1 | grep -v "^[0-9]* #p/[a-z]*/[0-9]*$" | cut -c1-500 >> $O
echo "== done" >> $O
