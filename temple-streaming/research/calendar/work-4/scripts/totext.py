import re,html,sys,os
for f in sys.argv[1:]:
    t=open(f,encoding='utf-8',errors='ignore').read()
    t=re.sub(r'<script.*?</script>','',t,flags=re.S)
    t=re.sub(r'<style.*?</style>','',t,flags=re.S)
    s=html.unescape(re.sub(r'<[^>]+>','\n',t))
    s=re.sub(r'[ \t]+',' ',s)
    s=re.sub(r'\n\s*\n+','\n',s)
    # keep after "Choose Year"
    i=s.find('Choose Year')
    s=s[i:] if i>0 else s
    j=s.find('Disclaimer') if 'Disclaimer' in s else len(s)
    open(f.replace('.html','.txt'),'w').write(s)
