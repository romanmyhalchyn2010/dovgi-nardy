# builds ../index.html, one self-contained page, from assets/
import re,os,base64
os.chdir(os.path.dirname(os.path.abspath(__file__)))
h=open('assets/index.html').read()
h=re.sub(r'<script src="(\w+\.js)"></script>',lambda m:'<script>\n'+open('assets/'+m[1]).read().replace('</script','<\\/script')+'</script>',h)
h=re.sub(r'url\((fonts/[\w-]+\.woff2)\)',lambda m:'url(data:font/woff2;base64,'+base64.b64encode(open('assets/'+m[1],'rb').read()).decode()+')',h)
h=h.replace('initial-scale=1,user-scalable=no','initial-scale=1,viewport-fit=cover')
h=h.replace('</style>','#app{padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}button{touch-action:manipulation}html,body{height:100dvh;-webkit-text-size-adjust:100%}</style>',1)
h=h.replace('</title>','</title><meta name="claude:search" content="Гра в довгі нарди проти комп’ютерного тренера або онлайн із другом, українською. Тренер показує кращі ходи й пояснює різницю. Є запити на гру, підказки, задачі, уроки та статистика. Спокійний фісташковий екран, проста пласка дошка. Long backgammon, narde trainer.">',1)
open('../index.html','w').write(h)
