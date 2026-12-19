const locales = [["en-US","American"],["en-GB","British"],["en-IN","Indian"],["en-AU","Australian"],["en-CA","Canadian"]] as const;
export const PERSONAS=locales.flatMap(([lang,country]) => (["Male","Female"] as const).map(gender=>({id:lang+"-"+gender,lang,label:country+" "+gender,gender})));
const male=/\b(male|david|mark|guy|daniel|george|rishi|ravi|james|liam|thomas|lee|oliver|aaron|alex|fred|andrew|brian|ryan|christopher|eric|roger|william|neil)\b/i;
const female=/\b(female|zira|samantha|susan|hazel|sonia|libby|heera|neerja|karen|natasha|moira|victoria|aria|jenny|clara|tessa|serena|fiona|kate|michelle|emma|ava|catherine|siri)\b/i;
export function voiceOptions(voices:SpeechSynthesisVoice[]) {
  const options=PERSONAS.map(p=>({...p, voice:voices.find(v=>v.lang.replace("_","-").toLowerCase()===p.lang.toLowerCase()&&(p.gender==="Male"?male:female).test(v.name))}));
  return [...options,{id:"device",lang:"en-US",label:"Device default",gender:undefined,voice:voices.find(v=>v.default&&v.lang.startsWith("en"))||voices.find(v=>v.lang==="en-US")||voices.find(v=>v.lang.startsWith("en"))||voices[0]}];
}
