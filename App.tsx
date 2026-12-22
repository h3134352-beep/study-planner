import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, SafeAreaView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import * as SQLite from "expo-sqlite";

type Subject = { id: number; title: string; priority: number; created_at: string };

export default function App() {
  const [db, setDb] = useState<SQLite.SQLiteDatabase | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newSubject, setNewSubject] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const database = await SQLite.openDatabaseAsync("study-planner.db");
        await database.execAsync(`PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS subjects (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, priority INTEGER NOT NULL DEFAULT 2, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
          CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
          INSERT OR IGNORE INTO settings (key, value) VALUES ('daily_goal_minutes', '120');`);
        const rows = await database.getAllAsync<Subject>("SELECT id, title, priority, created_at FROM subjects ORDER BY id DESC");
        if (active) { setDb(database); setSubjects(rows); }
      } catch {
        Alert.alert("خطا در راه‌اندازی", "پایگاه داده محلی آماده نشد. برنامه را دوباره اجرا کنید.");
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  async function refresh(database = db) {
    if (!database) return;
    setSubjects(await database.getAllAsync<Subject>("SELECT id, title, priority, created_at FROM subjects ORDER BY id DESC"));
  }
  async function addSubject() {
    const title = newSubject.trim();
    if (!title || !db) return;
    await db.runAsync("INSERT INTO subjects (title, priority) VALUES (?, ?)", title, 2);
    setNewSubject("");
    await refresh();
  }
  function removeSubject(item: Subject) {
    Alert.alert("حذف درس", `درس «${item.title}» حذف شود؟`, [
      {text:"انصراف",style:"cancel"},
      {text:"حذف",style:"destructive",onPress:async()=>{if(db){await db.runAsync("DELETE FROM subjects WHERE id = ?",item.id);await refresh();}}}
    ]);
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#315CBA"/><Text style={s.loading}>در حال آماده‌سازی برنامه…</Text></View>;

  return <SafeAreaView style={s.safe}>
    <StatusBar barStyle="dark-content" backgroundColor="#F4F7FC"/>
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS==="ios"?"padding":undefined}>
      <FlatList data={subjects} keyExtractor={x=>String(x.id)} contentContainerStyle={s.content}
        ListHeaderComponent={<View>
          <View style={s.top}>
            <View><Text style={s.eyebrow}>برنامه‌ریز شخصی یادگیری</Text><Text style={s.title}>سلام، آماده‌ای؟</Text><Text style={s.date}>{new Intl.DateTimeFormat("fa-IR",{weekday:"long",day:"numeric",month:"long"}).format(new Date())}</Text></View>
            <View style={s.logo}><Text style={s.logoText}>SP</Text></View>
          </View>
          <View style={s.hero}><Text style={s.heroLabel}>هدف پیشنهادی امروز</Text><Text style={s.heroNumber}>۲ ساعت</Text><Text style={s.heroHint}>قدم‌های کوچک، پیشرفت پیوسته</Text><View style={s.track}/><Text style={s.progress}>۰ از ۱۲۰ دقیقه تکمیل شده</Text></View>
          <View style={s.heading}><Text style={s.sectionTitle}>نمای کلی</Text><Text style={s.muted}>شروع مسیر</Text></View>
          <View style={s.stats}>
            <View style={s.stat}><Text style={s.statValue}>{subjects.length.toLocaleString("fa-IR")}</Text><Text style={s.statLabel}>درس‌ها</Text></View>
            <View style={s.stat}><Text style={s.statValue}>۰</Text><Text style={s.statLabel}>جلسه امروز</Text></View>
            <View style={s.stat}><Text style={s.statValue}>۰٪</Text><Text style={s.statLabel}>پیشرفت</Text></View>
          </View>
          <View style={s.heading}><Text style={s.sectionTitle}>درس‌های من</Text><Text style={s.muted}>مدیریت دروس</Text></View>
          <View style={s.addRow}><TextInput value={newSubject} onChangeText={setNewSubject} placeholder="مثلاً: ریاضی" placeholderTextColor="#9AA6B8" style={s.input} textAlign="right" returnKeyType="done" onSubmitEditing={addSubject}/><TouchableOpacity style={s.addButton} onPress={addSubject}><Text style={s.addText}>افزودن</Text></TouchableOpacity></View>
        </View>}
        renderItem={({item})=><TouchableOpacity style={s.subject} onLongPress={()=>removeSubject(item)}><View style={s.book}><Text>📘</Text></View><View style={s.subjectInfo}><Text style={s.subjectName}>{item.title}</Text><Text style={s.subjectMeta}>اولویت متوسط · برای حذف، چند لحظه نگه دارید</Text></View><Text style={s.chevron}>‹</Text></TouchableOpacity>}
        ListEmptyComponent={<View style={s.empty}><Text style={s.emptyTitle}>هنوز درسی اضافه نکرده‌ای</Text><Text style={s.emptyText}>اولین درس را وارد کن تا برنامه‌ریزی را شروع کنیم.</Text></View>}
        ListFooterComponent={<View style={s.footer}><Text style={s.footerTitle}>نسخه ۰.۱ · پایه برنامه</Text><Text style={s.footerText}>اطلاعات این نسخه روی همین دستگاه ذخیره می‌شود.</Text></View>}
      />
      <View style={s.nav}><Text style={s.navActive}>⌂  خانه</Text><Text style={s.navText}>▦  تقویم</Text><Text style={s.navText}>◷  تایمر</Text><Text style={s.navText}>⚙  تنظیمات</Text></View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:"#F4F7FC"},container:{flex:1},content:{paddingHorizontal:20,paddingTop:16,paddingBottom:24},
 center:{flex:1,alignItems:"center",justifyContent:"center",backgroundColor:"#F4F7FC"},loading:{marginTop:12,color:"#53627A"},
 top:{flexDirection:"row-reverse",justifyContent:"space-between",alignItems:"center",marginBottom:20},eyebrow:{color:"#6F7F98",fontSize:12,textAlign:"right",marginBottom:6},
 title:{color:"#172B4D",fontSize:25,fontWeight:"800",textAlign:"right"},date:{color:"#7D8AA0",fontSize:13,textAlign:"right",marginTop:5},
 logo:{width:48,height:48,borderRadius:16,backgroundColor:"#315CBA",alignItems:"center",justifyContent:"center"},logoText:{color:"#FFF",fontWeight:"800"},
 hero:{backgroundColor:"#315CBA",borderRadius:24,padding:20,marginBottom:24},heroLabel:{color:"#DCE7FF",fontSize:13,textAlign:"right"},
 heroNumber:{color:"#FFF",fontSize:32,fontWeight:"800",textAlign:"right",marginTop:5},heroHint:{color:"#DCE7FF",fontSize:12,textAlign:"right",marginTop:4},
 track:{height:7,borderRadius:8,backgroundColor:"#6F8BCB",marginTop:20},progress:{color:"#E6EDFF",fontSize:11,textAlign:"right",marginTop:8},
 heading:{flexDirection:"row-reverse",justifyContent:"space-between",alignItems:"center",marginBottom:12},sectionTitle:{color:"#1C2F50",fontSize:17,fontWeight:"800"},muted:{color:"#8794A8",fontSize:11},
 stats:{flexDirection:"row-reverse",gap:10,marginBottom:24},stat:{flex:1,backgroundColor:"#FFF",borderRadius:18,paddingVertical:16,alignItems:"center",borderWidth:1,borderColor:"#E8EDF5"},
 statValue:{color:"#315CBA",fontSize:22,fontWeight:"800"},statLabel:{color:"#77859B",fontSize:11,marginTop:5},
 addRow:{flexDirection:"row-reverse",gap:8,marginBottom:12},input:{flex:1,backgroundColor:"#FFF",borderRadius:14,paddingHorizontal:14,paddingVertical:12,borderWidth:1,borderColor:"#E1E8F2",color:"#1C2F50"},
 addButton:{backgroundColor:"#315CBA",borderRadius:14,paddingHorizontal:18,justifyContent:"center"},addText:{color:"#FFF",fontWeight:"700"},
 subject:{flexDirection:"row-reverse",alignItems:"center",backgroundColor:"#FFF",borderRadius:16,padding:13,marginBottom:9,borderWidth:1,borderColor:"#E8EDF5"},
 book:{width:42,height:42,borderRadius:13,backgroundColor:"#EEF3FF",alignItems:"center",justifyContent:"center"},subjectInfo:{flex:1,marginRight:12},
 subjectName:{color:"#243653",fontSize:14,fontWeight:"700",textAlign:"right"},subjectMeta:{color:"#91A0B4",fontSize:10,textAlign:"right",marginTop:5},chevron:{color:"#A4B0C1",fontSize:25,marginLeft:4},
 empty:{alignItems:"center",paddingVertical:24,backgroundColor:"#FFF",borderRadius:16,borderWidth:1,borderColor:"#E8EDF5"},emptyTitle:{color:"#40516D",fontSize:14,fontWeight:"700"},emptyText:{color:"#8A97AA",fontSize:11,marginTop:6,textAlign:"center"},
 footer:{alignItems:"center",paddingVertical:24},footerTitle:{color:"#7D8BA1",fontSize:11,fontWeight:"700"},footerText:{color:"#A0ACBC",fontSize:10,marginTop:5},
 nav:{height:66,backgroundColor:"#FFF",borderTopWidth:1,borderTopColor:"#E8EDF5",flexDirection:"row-reverse",justifyContent:"space-around",alignItems:"center"},navActive:{color:"#315CBA",fontSize:11,fontWeight:"800"},navText:{color:"#8996A9",fontSize:11}
});
