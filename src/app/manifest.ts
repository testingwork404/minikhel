import type { MetadataRoute } from 'next';
export const dynamic = 'force-static';
export default function manifest(): MetadataRoute.Manifest {
  return {
    id:'/', name:'MiniKhel', short_name:'MiniKhel', lang:'en',
    description:'Free arcade, puzzle, and two-player games you can play offline.',
    start_url:'/', scope:'/', display:'standalone', background_color:'#10101a', theme_color:'#10101a',
    categories:['games','entertainment'],
    icons:[
      {src:'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
      {src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
      {src:'/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
    ],
  };
}
