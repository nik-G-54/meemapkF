// Original, bundled, offline GIFs. No API key or third-party media requests.
export const GIF_STICKERS=[
  {id:'builtin:heart',label:'Heart',source:require('../../../assets/gifs/heart.gif') as number},
  {id:'builtin:sparkle',label:'Sparkle',source:require('../../../assets/gifs/sparkle.gif') as number},
  {id:'builtin:celebrate',label:'Celebrate',source:require('../../../assets/gifs/celebrate.gif') as number},
  {id:'builtin:thumb-up',label:'Thumbs up',source:require('../../../assets/gifs/thumb-up.gif') as number},
  {id:'builtin:laugh',label:'Laugh',source:require('../../../assets/gifs/laugh.gif') as number},
] as const;
export const gifSource=(id:string)=>GIF_STICKERS.find(sticker=>sticker.id===id)?.source??{uri:id};
