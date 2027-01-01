import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOnlineGifs,searchOnlineGifs} from '../src/components/canvas/online-gifs.ts';
const row={id:'demo',title:'Celebrate',username:'creator',url:'https://giphy.com/gifs/demo',images:{downsized:{url:'https://media.giphy.com/media/demo/giphy.gif?tracking=1'},fixed_height_small:{url:'https://media.giphy.com/media/demo/200.gif?tracking=2'}}};
test('GIPHY parser preserves secure direct media URLs and creator attribution',()=>{
  const gifs=parseOnlineGifs({data:[row,{...row,id:'unsafe',images:{downsized:{url:'https://untrusted.example/demo.gif'}}}]});
  assert.equal(gifs.length,1);assert.equal(gifs[0].uri,row.images.downsized.url);
  assert.equal(gifs[0].attribution,'@creator');assert.equal(gifs[0].sourceUrl,row.url);
});
test('search uses exact terms and G rating without sending application credentials',async()=>{
  const results=await searchOnlineGifs('happy + yay','demo-public-key',undefined,async(url,options)=>{
    const u=new URL(url);assert.equal(u.origin,'https://api.giphy.com');assert.equal(u.searchParams.get('q'),'happy + yay');
    assert.equal(u.searchParams.get('rating'),'g');assert.equal(u.searchParams.get('limit'),'12');
    assert.equal(options.headers,undefined);return new Response(JSON.stringify({data:[row]}));
  });
  assert.equal(results[0].id,'demo');
});
test('missing key and rate-limit are actionable',async()=>{
  await assert.rejects(searchOnlineGifs('hello',''),/beta API key/);
  await assert.rejects(searchOnlineGifs('hello','test',undefined,async()=>new Response('',{status:429})),/limit reached/);
});
