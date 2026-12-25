(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const form = $("command-form"), input = $("command-input"), conversation = $("conversation");
  const status = $("status"), micButton = $("mic-button"), voiceToggle = $("voice-toggle");
  const STORAGE_KEY = "jarvis.notes.v1";
  let voiceReplies = false;
  let recognition = null;

  function updateClock() {
    const now = new Date();
    $("clock").textContent = new Intl.DateTimeFormat(undefined,{hour:"2-digit",minute:"2-digit",hour12:true}).format(now);
    $("date").textContent = new Intl.DateTimeFormat(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(now);
  }
  updateClock(); setInterval(updateClock,1000);
  $("network-state").textContent = navigator.onLine ? "Connection available" : "Offline";
  addEventListener("online",()=> $("network-state").textContent="Connection available");
  addEventListener("offline",()=> $("network-state").textContent="Offline");

  function addMessage(who,text) {
    const article=document.createElement("article"); article.className="message "+(who==="JARVIS"?"jarvis-message":"user-message");
    const avatar=document.createElement("span"); avatar.className="avatar"; avatar.textContent=who==="JARVIS"?"J":"S";
    const body=document.createElement("div"); const label=document.createElement("strong"); label.textContent=who;
    const p=document.createElement("p"); p.textContent=text; body.append(label,p); article.append(avatar,body); conversation.append(article);
    conversation.scrollTop=conversation.scrollHeight;
    if(who==="JARVIS"&&voiceReplies&&"speechSynthesis" in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="en-IN";speechSynthesis.speak(u);}
  }
  function getNotes(){try{const v=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(v)?v:[];}catch{return [];}}
  function saveNotes(notes){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(notes));return true;}catch{return false;}}
  function calculate(expression){
    const cleaned=expression.replace(/[×x]/gi,"*").replace(/÷/g,"/").replace(/,/g,"");
    if(!/^[0-9+\-*/().%\s]+$/.test(cleaned)||!/[0-9]/.test(cleaned))return null;
    try{const result=Function('"use strict";return ('+cleaned+')')();return Number.isFinite(result)?String(Number(result.toFixed(8))):null;}catch{return null;}
  }
  function respond(command){
    const c=command.trim(), lower=c.toLowerCase();
    if(!c)return "Please type or say a command.";
    if(/^(help|commands|what can you do)\??$/.test(lower))return "I can tell the time and date, save and show notes, do basic calculations, and explain privacy. Try: “save a note call home” or “calculate 12 × 8”.";
    if(/^(what time is it|time|current time)\??$/.test(lower))return "It is "+new Intl.DateTimeFormat(undefined,{hour:"numeric",minute:"2-digit"}).format(new Date())+".";
    if(/^(what is the date|date|today's date|today date)\??$/.test(lower))return "Today is "+new Intl.DateTimeFormat(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date())+".";
    const noteMatch=c.match(/^(?:save|add|remember)(?: a)? note\s+(.+)$/i);
    if(noteMatch){const notes=getNotes();notes.push({text:noteMatch[1].trim(),createdAt:new Date().toISOString()});if(!saveNotes(notes))return "I couldn't save that note. Device storage may be full or disabled.";return "Saved locally on this device: “"+noteMatch[1].trim()+"”.";}
    if(/^(show|my|list) notes\??$/i.test(c)){const notes=getNotes();return notes.length?"Your saved notes:\n"+notes.map((n,i)=>(i+1)+". "+n.text).join("\n"):"You don't have any saved notes yet.";}
    if(/^(clear|delete|remove) notes\??$/i.test(c))return "For safety, note deletion is not available through voice commands. You can clear this app's site data in your browser settings.";
    if(/^(privacy|is this private|what happens to my data)\??$/i.test(lower))return "Your notes stay in this browser's local storage. This app has no analytics, AI API, or background recording. Speech input is optional and browser-dependent; some browsers send audio to their own recognition service. See SECURITY.md for details.";
    const mathMatch=c.match(/^(?:calculate|compute|what is)\s+(.+)\??$/i);
    if(mathMatch){const result=calculate(mathMatch[1].replace(/\?$/,""));return result===null?"I couldn't safely interpret that calculation. Try a simple expression such as 24 * 6.":"The answer is "+result+".";}
    if(/^(hello|hi|hey jarvis)[!. ]*$/i.test(c))return "Hello. I'm online in local mode and ready to help.";
    if(/^(stop speaking|be quiet)$/i.test(c)){if("speechSynthesis"in window)speechSynthesis.cancel();return "Voice output stopped.";}
    return "I don't have that capability yet. Type “help” to see what works in this version.";
  }
  form.addEventListener("submit",(event)=>{event.preventDefault();const value=input.value.trim();if(!value)return;addMessage("YOU",value);input.value="";status.textContent="Thinking";const answer=respond(value);addMessage("JARVIS",answer);status.textContent="Ready";});
  document.querySelectorAll("[data-command]").forEach(button=>button.addEventListener("click",()=>{input.value=button.dataset.command;form.requestSubmit();}));
  voiceToggle.addEventListener("click",()=>{voiceReplies=!voiceReplies;voiceToggle.textContent="Voice replies: "+(voiceReplies?"On":"Off");voiceToggle.setAttribute("aria-pressed",String(voiceReplies));if(!voiceReplies&&"speechSynthesis"in window)speechSynthesis.cancel();});
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(SpeechRecognition){
    recognition=new SpeechRecognition();recognition.lang="en-IN";recognition.interimResults=false;recognition.maxAlternatives=1;
    recognition.onstart=()=>{status.textContent="Listening";micButton.disabled=true;};
    recognition.onresult=(event)=>{input.value=event.results[0][0].transcript;form.requestSubmit();};
    recognition.onerror=(event)=>{status.textContent="Voice unavailable";addMessage("JARVIS","Voice input failed ("+event.error+"). You can still type commands.");};
    recognition.onend=()=>{micButton.disabled=false;if(status.textContent==="Listening")status.textContent="Ready";};
    micButton.addEventListener("click",()=>{try{recognition.start();}catch{status.textContent="Already listening";}});
    $("speech-support").textContent="Speech input supported by this browser; network use may apply.";
  }else{micButton.disabled=true;micButton.title="Speech recognition is not supported in this browser";$("speech-support").textContent="Speech recognition isn't supported here. Text commands still work.";}
  if("serviceWorker" in navigator && location.protocol!=="file:"){addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}));}
})();