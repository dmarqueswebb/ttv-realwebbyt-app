import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

type Post = { title: string; date: string; desc: string; link: string };
type Video = { title: string; date: string; id: string };

function clean(s: string) {
  return s
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&rsquo;|&lsquo;/g, "'").replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function grab(block: string, tag: string) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? clean(m[1]) : '';
}

export default function HomeScreen() {
  const [tab, setTab] = useState<'news' | 'videos'>('news');
  const [posts, setPosts] = useState<Post[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const player = useAudioPlayer(require('../../assets/music/Where-I-Been.mp3'));
  const musicStatus = useAudioPlayerStatus(player);

  useEffect(() => {
    player.loop = true;
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true });
    load();
  }, []);

  function toggleMusic() {
    if (musicStatus.playing) player.pause();
    else player.play();
  }

  async function load() {
    setLoading(true); setError('');
    try {
      const res = await fetch('https://realwebbyt.weebly.com/1/feed');
      const xml = await res.text();
      setPosts(xml.split('<item>').slice(1).map((b) => ({
        title: grab(b, 'title') || 'Untitled',
        date: grab(b, 'pubDate') ? new Date(grab(b, 'pubDate')).toLocaleDateString() : '',
        desc: grab(b, 'description').slice(0, 220),
        link: grab(b, 'link'),
      })));
    } catch { setError('Could not load blog. Pull down to retry.'); }

    try {
      const channelId = 'UCi5DwQsgaYVm1bNnu6RybOw';
      
      if (channelId) {
        const feed = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`)).text();
        setVideos(feed.split('<entry>').slice(1).map((b) => ({
          title: grab(b, 'title'),
          date: grab(b, 'published') ? new Date(grab(b, 'published')).toLocaleDateString() : '',
          id: grab(b, 'yt:videoId'),
        })).filter((v) => v.id));
      }
    } catch {}
    setLoading(false);
  }

  return (
    <View style={styles.container}>
      <Image source={require('../../assets/images/logo.jpg')} style={styles.logo} />
      <Text style={styles.brand}>TTV RealWebbYT Corporations</Text>
      <Text style={styles.sub}>Xavier Youngboy News</Text>

      <Pressable style={styles.musicBtn} onPress={toggleMusic}>
        <Text style={styles.musicText}>{musicStatus.playing ? '⏸ Where I Been' : '▶ Where I Been'}</Text>
      </Pressable>

      <View style={styles.tabs}>
        <Pressable style={[styles.tabBtn, tab === 'news' && styles.tabActive]} onPress={() => setTab('news')}>
          <Text style={styles.tabText}>📰 News</Text>
        </Pressable>
        <Pressable style={[styles.tabBtn, tab === 'videos' && styles.tabActive]} onPress={() => setTab('videos')}>
          <Text style={styles.tabText}>▶ Videos</Text>
        </Pressable>
      </View>

      {loading && !posts.length ? (
        <ActivityIndicator color="#1DB954" size="large" style={{ marginTop: 50 }} />
      ) : (
        <ScrollView style={{ width: '100%' }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor="#fff" />}>
          {!!error && tab === 'news' && <Text style={styles.error}>{error}</Text>}

          {tab === 'news' && posts.map((p, i) => (
            <Pressable key={i} style={styles.card} onPress={() => p.link && Linking.openURL(p.link)}>
              <Text style={styles.date}>{p.date}</Text>
              <Text style={styles.title}>{p.title}</Text>
              {!!p.desc && <Text style={styles.desc}>{p.desc}...</Text>}
              <Text style={styles.read}>Read more →</Text>
            </Pressable>
          ))}

          {tab === 'videos' && !videos.length && (
            <Text style={styles.error}>No videos loaded yet. Pull down to retry.</Text>
          )}
          {tab === 'videos' && videos.map((v) => (
            <Pressable key={v.id} style={styles.card} onPress={() => Linking.openURL(`https://www.youtube.com/watch?v=${v.id}`)}>
              <Image source={{ uri: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` }} style={styles.thumb} />
              <Text style={styles.date}>{v.date}</Text>
              <Text style={styles.title}>{v.title}</Text>
              <Text style={styles.read}>Watch on YouTube →</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A3D', paddingTop: 50 },
  logo: { width: 90, height: 90, borderRadius: 20, alignSelf: 'center', marginBottom: 12 },
  brand: { color: '#fff', fontSize: 24, fontWeight: 'bold', textAlign: 'center', paddingHorizontal: 16 },
  sub: { color: '#1DB954', fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginTop: 6, marginBottom: 10 },
  musicBtn: { alignSelf: 'center', backgroundColor: '#17175E', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20, marginBottom: 12 },
  musicText: { color: '#fff', fontWeight: 'bold' },
  tabs: { flexDirection: 'row', alignSelf: 'center', backgroundColor: '#17175E', borderRadius: 20, padding: 4, marginBottom: 6 },
  tabBtn: { paddingHorizontal: 28, paddingVertical: 9, borderRadius: 16 },
  tabActive: { backgroundColor: '#1DB954' },
  tabText: { color: '#fff', fontWeight: 'bold' },
  error: { color: '#ff8888', textAlign: 'center', marginVertical: 20 },
  card: { backgroundColor: '#17175E', borderRadius: 16, padding: 18, marginBottom: 14 },
  thumb: { width: '100%', height: 190, borderRadius: 12, marginBottom: 12 },
  date: { color: '#aaa', fontSize: 12, marginBottom: 6 },
  title: { color: '#fff', fontSize: 19, fontWeight: 'bold', lineHeight: 25 },
  desc: { color: '#ccc', fontSize: 14, lineHeight: 20, marginTop: 8 },
  read: { color: '#1DB954', fontWeight: 'bold', marginTop: 12 },
});