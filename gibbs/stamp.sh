#!/bin/sh
# 公開の前に実行する。版の番号を ver.json と index.html に書き、js の読みこみ先に番号を付ける（端末に残った古いファイルが混ざらない）
cd "$(dirname "$0")" && V=$(date -u +%m%d%H%M) python3 -I - <<'P'
import glob,json,os,re
v=os.environ['V']; s=open('index.html').read()
m={'three':re.search(r'"three":"([^"]+)"',s).group(1)}
for f in sorted(glob.glob('js/*.js')): m['./'+f]='./%s?v=%s'%(f,v)
s=re.sub(r'<script type="importmap">.*?</script>',lambda _:'<script type="importmap">'+json.dumps({'imports':m},separators=(',',':'))+'</script>',s,flags=re.S)
s=re.sub(r'src="js/main\.js[^"]*"','src="js/main.js?v=%s"'%v,s); s=re.sub(r"VER='\d*'","VER='%s'"%v,s)
open('index.html','w').write(s); open('ver.json','w').write(json.dumps({'v':v})); print(v)
P
