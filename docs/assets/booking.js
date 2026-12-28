const bookingURL = "https://booking.easy-rez.com/hotel-quinto-sol/es/home";
const email="quintosol@gshoteles.com.mx", groupEmail="reservasteo@gshoteles.com.mx";
const localDate = (d=new Date()) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
function following(value){const d=new Date(value+"T12:00:00");d.setDate(d.getDate()+1);return localDate(d);}
function readable(value){return value.split("-").reverse().join("/");}
function mail(to,subject,body){return "mailto:"+to+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);}
for(const shell of document.querySelectorAll("[data-reservation-shell]")){
 const tabs=[...shell.querySelectorAll("[data-reservation-tab]")];
 const params=new URLSearchParams(location.search);
 function selectTab(tab,focus=false){for(const t of tabs){const on=t===tab;t.setAttribute("aria-selected",String(on));t.tabIndex=on?0:-1;document.getElementById(t.getAttribute("aria-controls")).hidden=!on;} if(focus)tab.focus();}
 tabs.forEach((t,i)=>{t.addEventListener("click",()=>selectTab(t));t.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key)){e.preventDefault();const j=e.key==="Home"?0:e.key==="End"?tabs.length-1:(i+(e.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;selectTab(tabs[j],true);}});});
 selectTab(tabs.find(t=>t.dataset.reservationTab===params.get("tipo"))||tabs[0]);
 const form=shell.querySelector("[data-stay-form]");
 const checkin=form.elements.checkin, checkout=form.elements.checkout, room=form.elements.roomtype, adults=form.elements.adults;
 checkin.min=localDate();checkin.value=localDate();checkout.min=following(checkin.value);checkout.value=checkout.min;
 const selected=params.get("habitacion");if([...room.options].some(o=>o.value===selected))room.value=selected;
 const preview=shell.querySelector("[data-stay-preview]");
 function updateDates(){if(!checkin.value)return;checkout.min=following(checkin.value);if(!checkout.value||checkout.value<checkout.min)checkout.value=checkout.min;preview.hidden=true;}
 checkin.addEventListener("change",updateDates);
 for(const input of [checkout,room,adults])input.addEventListener("change",()=>preview.hidden=true);
 form.addEventListener("submit",e=>{e.preventDefault();if(!form.reportValidity())return;
 const max=Number(room.selectedOptions[0].dataset.max||5);if(Number(adults.value)>max){adults.setCustomValidity("Esta categoría permite hasta "+max+" huéspedes. Selecciona otra opción o contacta al hotel.");adults.reportValidity();adults.setCustomValidity("");return;}
 const summary="Llegada: "+readable(checkin.value)+"\nSalida: "+readable(checkout.value)+"\nHuéspedes: "+adults.value+"\nHabitación: "+room.selectedOptions[0].textContent;
 preview.querySelector("[data-summary]").textContent=summary;
 preview.querySelector("[data-send-email]").href=mail(email,"Consulta de hospedaje – Hotel Quinto Sol","Hola, quisiera consultar tarifa y disponibilidad.\n\n"+summary+"\n\nGracias.");
 preview.hidden=false;preview.scrollIntoView({behavior:"smooth",block:"nearest"});preview.focus({preventScroll:true});
 });
 const event=shell.querySelector("[data-rental-form]");
 event.elements.fecha.min=localDate();
 const ep=shell.querySelector("[data-event-preview]");
 event.addEventListener("input",()=>ep.hidden=true);
 event.addEventListener("submit",e=>{e.preventDefault();if(!event.reportValidity())return;const f=new FormData(event);
 const summary="Evento: "+f.get("evento")+"\nFecha: "+readable(f.get("fecha"))+"\nInvitados: "+f.get("invitados")+"\nEspacio: "+f.get("espacio");
 ep.querySelector("[data-summary]").textContent=summary;ep.querySelector("[data-send-email]").href=mail(groupEmail,"Cotización de evento – Hotel Quinto Sol","Hola, solicito una cotización.\n\n"+summary+"\n\nGracias.");ep.hidden=false;ep.scrollIntoView({behavior:"smooth",block:"nearest"});ep.focus({preventScroll:true});
 });
}
const contact=document.querySelector("#qs-contact");
if(contact){
 let requested=new URLSearchParams(location.search).get("tema");
 if([...contact.elements.tema.options].some(o=>o.value===requested))contact.elements.tema.value=requested;
 contact.addEventListener("submit",e=>{e.preventDefault();if(!contact.reportValidity())return;const f=new FormData(contact);
 const to=["Eventos","Grupos"].includes(f.get("tema"))?groupEmail:email;
 const href=mail(to,"Consulta: "+f.get("tema")+" – Hotel Quinto Sol","Nombre: "+f.get("nombre")+"\nCorreo: "+f.get("correo")+"\n\n"+f.get("mensaje"));const status=document.querySelector("#contact-status");status.hidden=false;status.querySelector("a").href=href;status.focus();
 });
}
