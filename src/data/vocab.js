// Curated offline vocabulary for ABC Lima Dasar (no external API).
// Categories: hewan/animals, makanan/food, kota/cities, benda/objects, nama/names.
// Words are lowercase; validation strips spaces, dashes and accents.
// Cities and names are shared by both languages.

const split = (s) => s.trim().split(/\s*,\s*/).filter(Boolean);

const CITIES = split(`ambon, ampenan, amlapura, atambua, bandung, banda aceh, bandar lampung, banjarmasin, balikpapan, batam, bekasi, bengkulu, bitung, blitar, bogor, bontang, bukittinggi, binjai, banyuwangi, baubau,
cilegon, cimahi, cirebon, cianjur, cilacap, ciamis, cikarang, curup, denpasar, depok, dumai, demak, dili, donggala, ende, enrekang, empat lawang, fakfak, flores, garut, gorontalo, gresik, gunungsitoli, gianyar,
jakarta, jambi, jayapura, jember, jombang, jepara, indramayu, inderagiri, kediri, kendari, kupang, kudus, karawang, ketapang, klaten, kebumen, kotabaru, kuningan, lamongan, langsa, lhokseumawe, lubuklinggau, lumajang, lombok, labuan bajo,
madiun, magelang, makassar, malang, manado, mataram, medan, metro, mojokerto, merauke, muntilan, nabire, natuna, negara, nganjuk, ngawi, nunukan, ogan, ombilin, padang, palembang, palu, pangkalpinang, pasuruan, pekalongan, pekanbaru, pontianak, probolinggo, purwokerto, purwakarta,
rembang, rangkasbitung, ruteng, rantau, sabang, salatiga, samarinda, semarang, serang, sibolga, singkawang, solo, sorong, sukabumi, surabaya, sumedang, sumenep, tangerang, tarakan, tasikmalaya, tegal, ternate, tidore, tual, tuban, tulungagung, ubud, ungaran, ujung pandang,
wamena, wonosobo, wonogiri, waingapu, yogyakarta, yalimo, amsterdam, athena, bangkok, berlin, cairo, chicago, dubai, delhi, edinburgh, frankfurt, geneva, hanoi, istanbul, jeddah, kairo, kyoto, london, lisbon, madrid, manila, mekah, madinah, nairobi, osaka, oslo, paris, praha, roma, rome, seoul, sydney, tokyo, toronto, vancouver, vienna, wina, zurich`);

const NAMES = split(`adi, agus, ahmad, aisyah, ani, anton, arif, asep, ayu, bagus, bambang, bayu, bima, budi, bunga, cahya, citra, candra, cecep, dewi, dimas, dian, dodi, dina, eka, edi, endah, erik, evi, fajar, fitri, farhan, fani, galih, gita, gilang, guntur,
hadi, hana, hendra, heru, ida, ika, indra, intan, iwan, joko, jamal, jihan, juwita, kartika, kiki, kurnia, koko, lestari, lina, lukman, lia, mawar, mega, made, maya, nanda, nia, nur, novi, nyoman, oki, oka, olivia, omar, putri, putu, puspa, panji,
qori, rahmat, raka, rani, rina, rudi, sari, sinta, slamet, surya, siti, tono, tika, tri, tutik, udin, umi, utari, vina, wahyu, wulan, wati, widya, yanto, yudi, yuni, yoga, zaki, zahra, zainal`);

const ID = {
  hewan: split(`anjing, ayam, angsa, anoa, ular, babi, bebek, beruang, buaya, belalang, burung, banteng, badak, bekicot, cicak, cacing, capung, cumi, cenderawasih, domba, dugong, elang, entok, gajah, gagak, gurita, harimau, hiu, ikan, itik,
jerapah, jangkrik, jalak, kambing, kucing, kuda, kelinci, kerbau, kupu-kupu, kura-kura, kancil, katak, kalong, laba-laba, lebah, lumba-lumba, landak, lele, macan, monyet, merpati, musang, nyamuk, nuri, orangutan, onta, owa, panda, pinguin, penyu, pipit, rusa, rajawali,
semut, sapi, singa, serigala, siput, tikus, tupai, tokek, tapir, udang, ulat, unta, walet, walrus, yak, zebra`),
  makanan: split(`apem, ayam goreng, arem-arem, bakso, bakwan, bubur, batagor, brownies, bika ambon, cilok, cireng, cendol, combro, cakwe, dodol, donat, dadar gulung, empal, es campur, es teler, gado-gado, gudeg, getuk, gulai, gorengan,
ikan bakar, intip, jagung bakar, jengkol, jenang, kerupuk, ketoprak, klepon, kolak, kue lapis, karedok, lontong, lemper, lumpia, laksa, martabak, mi ayam, mie goreng, nasi goreng, nasi uduk, nastar, onde-onde, opor, otak-otak, pempek, pecel, pisang goreng, putu, perkedel,
rendang, rawon, rujak, risoles, roti, sate, soto, siomay, serabi, semur, tahu, tempe, tongseng, tumpeng, tape, urap, uli, wajik, wedang ronde, yoghurt, zuppa soup`),
  benda: split(`ayunan, almari, anting, bola, buku, botol, bantal, baju, cermin, cangkir, cincin, celana, dompet, dasi, dayung, ember, engsel, gunting, gelas, garpu, gitar, gergaji, gayung, handuk, helm, ikat pinggang, jam, jaket, jarum, jendela,
kursi, kunci, kipas, kaca, kalung, kompor, layang-layang, lampu, lemari, lilin, meja, mangkuk, mobil, obeng, ompreng, payung, pensil, piring, pintu, panci, radio, rak, rantang, sapu, sendok, sepatu, sisir, sandal, tas, topi, telepon, tikar, televisi, tangga,
ulekan, uang, vas, wajan, wayang, yoyo, zipper`),
};

const EN = {
  animals: split(`ant, ape, alligator, bear, bee, bird, buffalo, butterfly, bat, camel, cat, cow, crab, crocodile, deer, dog, dolphin, duck, donkey, eagle, eel, elephant, emu, fish, fox, frog, goat, goose, gorilla, giraffe, horse, hen, hippo, hamster,
ibis, iguana, impala, jaguar, jellyfish, kangaroo, koala, kitten, lion, lizard, llama, leopard, monkey, mouse, moose, mole, newt, nightingale, octopus, owl, ostrich, otter, panda, parrot, penguin, pig, pigeon, quail, rabbit, rat, rhino, raven,
shark, sheep, snake, spider, squirrel, tiger, turtle, toad, turkey, urchin, vulture, viper, walrus, whale, wolf, worm, yak, zebra`),
  food: split(`apple, avocado, bacon, banana, bread, burger, butter, cake, carrot, cheese, chicken, chocolate, cookie, corn, donut, dumpling, egg, eggplant, fries, fish, grape, honey, hotdog, ice cream, jam, jelly, kebab, kiwi, lemon, lasagna, mango, milk, muffin, meatball,
noodles, nuts, omelette, orange, pancake, pasta, pizza, pie, popcorn, quiche, rice, ramen, salad, sandwich, satay, soup, sushi, taco, toast, tofu, udon, vanilla, waffle, watermelon, yogurt, zucchini`),
  objects: split(`apron, anchor, bag, ball, bed, book, bottle, broom, bucket, candle, chair, clock, comb, cup, desk, door, drum, envelope, eraser, fan, fork, glass, glove, guitar, hammer, hat, helmet, ink, iron, jacket, jar, key, kettle, kite, lamp, ladder, lock,
mirror, mug, needle, notebook, net, oven, pen, pencil, pillow, plate, pot, quilt, radio, ring, rope, ruler, scissors, shoe, sock, spoon, table, towel, toy, umbrella, vase, wallet, watch, window, yoyo, zipper`),
};

export const VOCAB = {
  id: { hewan: ID.hewan, makanan: ID.makanan, kota: CITIES, benda: ID.benda, nama: NAMES },
  en: { hewan: EN.animals, makanan: EN.food, kota: CITIES, benda: EN.objects, nama: NAMES },
};

export const norm = (w) => String(w || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');

/** Is `word` a valid answer for category/letter in `lang`? Returns the canonical word or null. */
export function validWord(lang, cat, letter, word) {
  const w = norm(word);
  if (!w || w[0] !== letter.toLowerCase()) return null;
  const list = (VOCAB[lang] || VOCAB.id)[cat] || [];
  const hit = list.find((x) => norm(x) === w);
  return hit || null;
}

export function wordsFor(lang, cat, letter) {
  return ((VOCAB[lang] || VOCAB.id)[cat] || []).filter((x) => norm(x)[0] === letter.toLowerCase());
}
