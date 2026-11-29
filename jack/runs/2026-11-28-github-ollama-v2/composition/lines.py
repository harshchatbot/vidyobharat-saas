# id, who, caption (Roman), voice text (Devanagari; '|' = separately rendered phrase), mood per phrase
LINES = [
 ('h01_limit','harsh','Raat ke do baje... kal exam... aur AI bolta hai, limit khatam!','रात के दो बजे...|कल एग्ज़ाम...|और एआई बोलता है...|लिमिट ख़त्म!','tired|worried|setup|shock'),
 ('h02_wifi','harsh','Arre yaar! Upar se hostel ka Wi-Fi bhi gaya! Ab kya karoon?','अरे यार! ऊपर से हॉस्टल का वाई-फ़ाई भी गया!|अब क्या करूँ?','panic|helpless'),
 ('b03_ask','bit','Kabhi socha hai... AI tumhare laptop ke andar hi chale? Bina internet... bilkul free?','कभी सोचा है...|एआई तुम्हारे लैपटॉप के अंदर ही चले?|बिना इंटरनेट... बिल्कुल फ़्री?','mystery|curious|tease'),
 ('h04_no','harsh','Hmm... aisa bhi hota hai kya?','हम्म... ऐसा भी होता है क्या?','doubt'),
 ('b05_repo','bit','Hota hai! Is hafte ka GitHub repo... Ollama!','होता है!|इस हफ़्ते का GitHub repo... ओलामा!','excited|reveal'),
 ('b06_cmd','bit','Bas ek command likho... ollama run llama3.2','बस एक कमांड लिखो...|ओलामा रन, लामा थ्री पॉइंट टू।','calm|slow'),
 ('b07_file','bit','Ek baar, 2 GB ki file aati hai... yeh hai AI ka dimaag!','एक बार, दो जीबी की फ़ाइल आती है...|ये है एआई का दिमाग़!','explain|wow'),
 ('b08_in','bit','Chalo... andar chalte hain!','चलो...|अंदर चलते हैं!','excited|excited'),
 ('b09_ram','bit','Yeh dimaag SSD yaani almari se nikalkar... RAM yaani desk pe baithta hai.','ये दिमाग़ SSD यानी अलमारी से निकलकर...|RAM यानी डेस्क पे बैठता है।','explain|slow'),
 ('b10_guess','bit','Phir processor ek-ek word guess karta hai... bilkul phone ke autocomplete jaisa!','फिर प्रोसेसर...|एक-एक वर्ड गेस करता है...|बिल्कुल फ़ोन के ऑटोकम्प्लीट जैसा!','explain|slow|wow'),
 ('b11_local','bit','Sab kuch tumhare laptop pe... na internet, na bill! Data bhi tumhara.','सब कुछ तुम्हारे लैपटॉप पे...|ना इंटरनेट, ना बिल!|डेटा भी तुम्हारा।','explain|excited|warm'),
 ('h12_padhai','harsh','Matlab... ab mera laptop khud padhayega?!','मतलब... अब मेरा लैपटॉप ख़ुद पढ़ाएगा?!','amazed'),
 ('r12b_soja','sallu','Shhh... nakko miyan! Laptop se baatein baad mein... so ja!','श्श्श... नक्को मियाँ!|लैपटॉप से बातें बाद में... सो जा!','sleepy|sleepy'),
 ('b13_ram8','bit','Haan haan! 8 GB RAM kaafi hai. Chhote model se shuru karo.','हाँ हाँ!|8 GB RAM काफ़ी है।|छोटे मॉडल से शुरू करो।','whisper|calm|calm'),
 ('h14_morning','harsh','Wi-Fi aaye na aaye... padhai nahi rukegi!','वाई-फ़ाई आए ना आए...|पढ़ाई नहीं रुकेगी!','proud|proud'),
 ('b15_name','bit','Naam yaad rakho... Ollama! Free hai, open source hai.','नाम याद रखो... ओलामा!|फ़्री है, ओपन सोर्स है।','reveal|warm'),
 ('h16_cta','harsh','Link bio mein... har Wednesday naya repo, follow karo!','लिंक बायो में...|हर वेडनेसडे नया रेपो,|फ़ॉलो करो!','friendly|friendly|excited'),
]
def pause(ph, mood=''):
    if mood == 'hmm': return .7
    if ph.endswith('...'): return .45
    if ph[-1] == '?': return .38
    if ph[-1] == '!': return .28
    if ph[-1] == ',': return .16
    return .3
