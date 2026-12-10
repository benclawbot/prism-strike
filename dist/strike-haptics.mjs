// Hit feedback is opt-out and uses the device's native browser API when available.
const KEY='prism-strike-haptics-v1';
export function hitFeedback({mobile,nav,storage}){
 const supported=!!mobile&&typeof nav?.vibrate==='function';
 let enabled=supported;
 if(supported){try{enabled=storage.getItem(KEY)!=='off'}catch{}}
 return {
  supported,get enabled(){return enabled},
  toggle(){if(!supported)return false;enabled=!enabled;try{storage.setItem(KEY,enabled?'on':'off')}catch{}return enabled},
  hit(shielded=false){if(!enabled)return false;try{return !!nav.vibrate(shielded?23:48)}catch{return false}},
 };
}
