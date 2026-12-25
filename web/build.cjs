const fs=require('node:fs')
const read=path=>fs.readFileSync(path,'utf8')
const url=(_,path,ext)=>'data:'+({svg:'image/svg+xml',woff2:'font/woff2',webp:'image/webp',png:'image/png'})[ext]+';base64,'+fs.readFileSync(path).toString('base64')
const scripts=['questions','library','app','plus'].map(s=>read(s+'.js')).join('\n;\n')
const html=read('index.html').replace(/\s*<link rel="(preload|manifest)".*>/g,'').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>').replace(/\s*<script.*<\/script>/g,'').replace(/(assets\/[a-z0-9-]+\.(woff2|webp|svg|png))/g,url).replace('</body>',()=>'<script>window.offlineEdition=true;\n'+scripts+'</script>\n</body>')
fs.writeFileSync('../Purana-Quiz.html',html.replace('</head>',()=>'<script type="text/plain">'+read('assets/lora-LICENSE.txt')+'\n'+read('assets/dmsans-LICENSE.txt')+'</script></head>'))
const base=read('questions.js')+'\n;\n'+read('library.js')
const {bank:data,translated,localizedQuestion}=Function(base+';return {bank,translated,localizedQuestion}')()
for(let language=0;language<5;language++){
 const prompts=new Set()
 for(const record of data){
  if(language&&!translated(record))continue
  const q=localizedQuestion(record,language)
  if(!q.prompt?.endsWith('?')||prompts.has(q.prompt)||q.options.some(x=>!x?.trim())||new Set(q.options).size!==4){
   throw Error('Invalid or duplicate question '+q.id+' in language '+language)
  }
  prompts.add(q.prompt)
 }
 console.log('Language',language, prompts.size,'unique questions')
}
if(new Set(data.map(q=>q.id)).size!==data.length||data.some(q=>!q.note||!q.source||q.options.length!==4||new Set(q.options).size!==4))throw Error('Check bank')
fs.writeFileSync('bank.json',JSON.stringify(data))
console.log(data.length,'items checked')
