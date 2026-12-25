(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const form=$("command-form"), input=$("command-input"), conversation=$("conversation");
  const status=$("status"), micButton=$("mic-button"), voiceToggle=$("voice-toggle"), langToggle=$("lang-toggle");
  const STORAGE_KEY="jarvis.notes.v1";
  let voiceReplies=false, language="en-IN", recognition=null;

  function updateClock(){
    const now=new Date();
    $("clock").textContent=new Intl.DateTimeFormat("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true,timeZone:"Asia/Kolkata"}).format(now);
    $("date").textContent=new Intl.DateTimeFormat("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Kolkata"}).format(now);
  }
  updateClock(); setInterval(updateClock,1000);
  $("network-state").textContent=navigator.onLine?"Connection available":"Offline";
  addEventListener("online",()=> $("network-state").textContent="Connection available");
  addEventListener("offline",()=> $("network-state").textContent="Offline");

  function addMessage(who,text){
    const article=document.createElement("article");article.className="message "+(who==="JARVIS"?"jarvis-message":"user-message");
    const avatar=document.createElement("span");avatar.className="avatar";avatar.textContent=who==="JARVIS"?"J":"S";
    const body=document.createElement("div"),label=document.createElement("strong"),p=document.createElement("p");
    label.textContent=who;p.textContent=text;body.append(label,p);article.append(avatar,body);conversation.append(article);conversation.scrollTop=conversation.scrollHeight;
    if(who==="JARVIS"&&voiceReplies&&"speechSynthesis"in window){speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang=language;speechSynthesis.speak(utterance);}
  }
  function getNotes(){try{const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(value)?value:[];}catch{return [];}}
  function saveNotes(notes){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(notes));return true;}catch{return false;}}

  // A small arithmetic parser: accepts numbers and + - * / % parentheses only.
  // It never evaluates user text as JavaScript.
  function calculate(source){
    const text=source.replace(/[×x]/gi,"*").replace(/÷/g,"/").replace(/,/g,"").replace(/\s+/g,"");
    if(!text||!/^[0-9.+*/%()-]+$/.test(text))return null;
    let i=0;
    function number(){if(text[i]==="+"||text[i]==="-"){const sign=text[i++]==="-"?-1:1;return sign*number();}
      if(text[i]==="("){i++;const value=expression();if(text[i++]!==")")throw Error("paren");return value;}
      const start=i;while(i<text.length&&/[0-9.]/.test(text[i]))i++;
      if(start===i)throw Error("number");const value=Number(text.slice(start,i));if(!Number.isFinite(value))throw Error("number");return value;}
    function term(){let value=number();while(i<text.length&&/[*/%]/.test(text[i])){const op=text[i++],right=number();if((op==="/"||op==="%")&&right===0)throw Error("zero");value=op==="*"?value*right:op==="/"?value/right:value%right;}return value;}
    function expression(){let value=term();while(i<text.length&&(text[i]==="+"||text[i]==="-")){const op=text[i++],right=term();value=op==="+"?value+right:value-right;}return value;}
    try{const result=expression();if(i!==text.length||!Number.isFinite(result))return null;return String(Number(result.toFixed(8)));}catch{return null;}
  }

  function respond(command){
    const c=command.trim(),lower=c.toLowerCase(),te=language==="te-IN";
    if(!c)return te?"దయచేసి ఒక ఆదేశాన్ని టైప్ చేయండి లేదా చెప్పండి.":"Please type or say a command.";
    if(/^(help|commands|what can you do|సహాయం|ఏమి చేయగలవు)\??$/i.test(c))return te?"నేను సమయం, తేదీ చెప్పగలను; నోట్స్ సేవ్ చేసి చూపగలను; సాధారణ లెక్కలు చేయగలను. ఉదాహరణ: “నోట్ రాయు ఇంటికి ఫోన్ చేయాలి”.":"I can tell the time and date, save and show notes, and do basic calculations. Try “save a note call home” or “calculate 12 × 8”.";
    if(/^(what time is it|time|current time|సమయం|ఇప్పుడు టైమ్ ఎంత)\??$/i.test(c))return (te?"ఇప్పుడు సమయం ":"It is ")+new Intl.DateTimeFormat(te?"te-IN":"en-IN",{hour:"numeric",minute:"2-digit",timeZone:"Asia/Kolkata"}).format(new Date())+".";
    if(/^(what is the date|date|today's date|today date|ఈరోజు తేదీ|తేదీ)\??$/i.test(c))return (te?"ఈరోజు ":"Today is ")+new Intl.DateTimeFormat(te?"te-IN":"en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Kolkata"}).format(new Date())+".";
    const noteMatch=c.match(/^(?:save|add|remember)(?: a)? note\s+(.+)$/i)||c.match(/^(?:నోట్ రాయు|నోట్ సేవ్ చేయి|గుర్తుంచుకో)\s+(.+)$/i);
    if(noteMatch){const notes=getNotes();notes.push({text:noteMatch[1].trim(),createdAt:new Date().toISOString()});if(!saveNotes(notes))return te?"నోట్ సేవ్ కాలేదు. బ్రౌజర్ స్టోరేజ్ అందుబాటులో లేదేమో.":"I couldn't save that note. Device storage may be full or disabled.";return te?"ఈ డివైస్‌లో నోట్ సేవ్ చేశాను: “"+noteMatch[1].trim()+"”.":"Saved locally on this device: “"+noteMatch[1].trim()+"”.";}
    if(/^(show|my|list) notes\??$/i.test(c)||/^(నా నోట్స్|నోట్స్ చూపించు)\??$/i.test(c)){const notes=getNotes();return notes.length?(te?"మీ నోట్స్:\n":"Your saved notes:\n")+notes.map((n,i)=>(i+1)+". "+n.text).join("\n"):(te?"ఇంకా నోట్స్ లేవు.":"You don't have any saved notes yet.");}
    if(/^(clear|delete|remove) notes\??$/i.test(c)||/^నోట్స్ తొలగించు$/i.test(c))return te?"భద్రత కోసం వాయిస్ ద్వారా నోట్స్ తొలగించడం నిలిపివేశాను. బ్రౌజర్ సెట్టింగ్స్‌లో ఈ సైట్ డేటాను తొలగించవచ్చు.":"For safety, note deletion is disabled through commands. You can clear this app's site data in your browser settings.";
    if(/^(privacy|is this private|what happens to my data)\??$/i.test(c)||/^గోప్యత$/i.test(c))return te?"మీ నోట్స్ ఈ బ్రౌజర్‌లోనే ఉంటాయి. ఈ యాప్‌లో ట్రాకింగ్ లేదా బ్యాక్‌గ్రౌండ్ రికార్డింగ్ లేదు. కొన్ని బ్రౌజర్లలో వాయిస్ గుర్తింపు ఆడియోను బ్రౌజర్ సేవకు పంపవచ్చు; అది పూర్తిగా ఆఫ్‌లైన్ కాదు.":"Your notes stay in this browser's local storage. There is no analytics or background recording. Some browsers send speech audio to their recognition service, so voice input is not guaranteed offline.";
    const mathMatch=c.match(/^(?:calculate|compute|what is)\s+(.+)\??$/i)||c.match(/^(?:లెక్కించు|ఎంత)\s+(.+)\??$/i);
    if(mathMatch){const result=calculate(mathMatch[1].replace(/\?$/,""));return result===null?(te?"ఆ లెక్కను అర్థం చేసుకోలేకపోయాను. ఉదాహరణ: 24 * 6":"I couldn't interpret that calculation. Try a simple expression such as 24 * 6."):(te?"సమాధానం ":"The answer is ")+result+".";}
    if(/^(hello|hi|hey jarvis|హలో|నమస్కారం)[!. ]*$/i.test(c))return te?"నమస్కారం! నేను సిద్ధంగా ఉన్నాను.":"Hello. I'm ready to help.";
    if(/^(stop speaking|be quiet|మాట్లాడటం ఆపు)$/i.test(c)){if("speechSynthesis"in window)speechSynthesis.cancel();return te?"సరే.":"Voice output stopped.";}
    return te?"ఈ ఫీచర్ ఇంకా అందుబాటులో లేదు. “సహాయం” అని అడగండి.":"I don't have that capability yet. Type “help” to see what works in this version.";
  }

  form.addEventListener("submit",event=>{event.preventDefault();const value=input.value.trim();if(!value)return;addMessage("YOU",value);input.value="";status.textContent="Working";const answer=respond(value);addMessage("JARVIS",answer);status.textContent="Ready";});
  document.querySelectorAll("[data-command]").forEach(button=>button.addEventListener("click",()=>{input.value=button.dataset.command;form.requestSubmit();}));
  voiceToggle.addEventListener("click",()=>{voiceReplies=!voiceReplies;voiceToggle.textContent="Voice replies: "+(voiceReplies?"On":"Off");voiceToggle.setAttribute("aria-pressed",String(voiceReplies));if(!voiceReplies&&"speechSynthesis"in window)speechSynthesis.cancel();});
  function setLanguage(){language=language==="en-IN"?"te-IN":"en-IN";langToggle.textContent=language==="te-IN"?"Language: తెలుగు":"Language: English";if(recognition)recognition.lang=language;}
  langToggle.addEventListener("click",setLanguage);
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(SpeechRecognition){
    recognition=new SpeechRecognition();recognition.lang=language;recognition.interimResults=false;recognition.maxAlternatives=1;
    recognition.onstart=()=>{status.textContent="Listening";micButton.disabled=true;};
    recognition.onresult=event=>{input.value=event.results[0][0].transcript;form.requestSubmit();};
    recognition.onerror=event=>{status.textContent="Voice unavailable";addMessage("JARVIS","Voice input failed ("+event.error+"). You can still type commands.");};
    recognition.onend=()=>{micButton.disabled=false;if(status.textContent==="Listening")status.textContent="Ready";};
    micButton.addEventListener("click",()=>{try{recognition.lang=language;recognition.start();}catch{status.textContent="Already listening";}});
    $("speech-support").textContent="Speech input is browser-dependent; network use may apply.";
  }else{micButton.disabled=true;micButton.title="Speech recognition is not supported in this browser";$("speech-support").textContent="Speech recognition isn't supported here. Text commands still work.";}
  if("serviceWorker"in navigator&&location.protocol!=="file:"){addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}));}
})();