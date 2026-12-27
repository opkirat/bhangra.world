import {mkdir, writeFile} from 'node:fs/promises'
process.loadEnvFile()
if (!process.env.KEY) throw Error('Missing KEY in .env')
async function api(resource, params) {
  const response = await fetch('https://www.googleapis.com/youtube/v3/'+resource+'?'+new URLSearchParams({...params,key:process.env.KEY}))
  const data = await response.json()
  if (!response.ok) throw Error(response.status+' '+JSON.stringify(data.error).replaceAll(process.env.KEY,"[redacted]"))
  return data
}
const {items:[channel]} = await api('channels',{part:'snippet,statistics,contentDetails,brandingSettings',id:'UCP8BMU-_NtmYeY4PiVPiBwg'})
if (!channel) throw Error('Channel not found')
console.log(channel.id,channel.snippet.title,channel.snippet.customUrl,channel.statistics)
const videos = new Map()
let pageToken = ''
do {
  const page = await api('playlistItems', {part:'contentDetails',playlistId:channel.contentDetails.relatedPlaylists.uploads,maxResults:50,pageToken})
  const ids = page.items.map(item => item.contentDetails.videoId)
  if (ids.length) {
    const batch = await api('videos',{part:'snippet,statistics,contentDetails',id:ids.join(',')})
    for (const video of batch.items) videos.set(video.id,video)
  }
  pageToken = page.nextPageToken
} while (pageToken)
await mkdir('data',{recursive:true})
await writeFile('data/gabrootv.json',JSON.stringify({retrievedAt:new Date(),channel,videos:[...videos.values()]},null,2))
console.log('Videos saved:',videos.size)
