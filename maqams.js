/* Maqam Lab — maqam data
 *
 * Pitches are given in cents above the tonic, using the 24-tone equal
 * temperament (24-TET) notation that Arabic music adopted around 1900:
 * the octave is cut into 24 equal steps, so one quarter tone = 50 cents.
 *
 * This notation is a practical approximation, not the truth of the music:
 * real intonation is finer and changes with region, era and teacher
 * (see README for sources). Everything the app plays is built from these
 * numbers, so what you hear matches what you see on the wheel.
 *
 * Note spelling used in the labels:
 *   "E-"  = E lowered by a quarter tone (half-flat)
 *   "C+"  = C raised by a quarter tone (half-sharp)
 *   "B♭"  = B flat (ordinary semitone flat)
 */
window.MAQAMAT = [
  {
    id: 'rast',
    ar: 'راست',
    en: 'Rast',
    root: 0, // C4, in cents above C4
    degrees: [0, 200, 350, 500, 700, 900, 1050, 1200],
    labels: ['C', 'D', 'E-', 'F', 'G', 'A', 'B-', 'C'],
    family: { ar: 'عائلة راست — أساس المقامات العربية', en: 'Rast family — the mother of Arabic maqamat' },
    mood: { ar: 'رصين، مهيب، رحب', en: 'Dignified, spacious, optimistic' },
    note: {
      ar: 'السلم بيبدأ جنس راست (200 + 150 + 200 سنت) وبعدين جنس نهاوند أو راست على الخامسة. أشهر مقام في الموسيقى العربية.',
      en: 'Begins with a Rast jins (200 + 150 + 200 cents), then a Nahawand or Rast jins on the fifth. The most common maqam in the Arabic repertory.'
    },
    example: '«الأطلال» — أم كلثوم (مطلع راست)'
  },
  {
    id: 'bayati',
    ar: 'بياتي',
    en: 'Bayati',
    root: 200, // D4
    degrees: [0, 150, 300, 500, 700, 800, 1000, 1200],
    labels: ['D', 'E-', 'F', 'G', 'A', 'B♭', 'C', 'D'],
    family: { ar: 'عائلة بياتي', en: 'Bayati family' },
    mood: { ar: 'دافئ، حنين، حميم', en: 'Warm, wistful, intimate' },
    note: {
      ar: 'جنس بياتي (150 + 150 + 200 سنت) على الأساس، وبعده نهاوند أو راست على الرابعة. مقام المواويل والقصص الشعبية.',
      en: 'A Bayati jins (150 + 150 + 200 cents) on the tonic, then Nahawand or Rast on the fourth. The maqam of mawwal singing and folk storytelling.'
    },
    example: '«يا ريت منّون» — فيروز'
  },
  {
    id: 'hijaz',
    ar: 'حجاز',
    en: 'Hijaz',
    root: 200, // D4
    degrees: [0, 100, 400, 500, 700, 800, 1000, 1200],
    labels: ['D', 'E♭', 'F♯', 'G', 'A', 'B♭', 'C', 'D'],
    family: { ar: 'عائلة حجاز', en: 'Hijaz family' },
    mood: { ar: 'شجن، غموض، اشتياق', en: 'Yearning, shadowed, far-away' },
    note: {
      ar: 'أشهر لون في الموسيقى العربية: نصف تون + تون ونصف (100 + 300 سنت). في كل حاجة من المواويل الحلبية لأغاني السفر.',
      en: 'The most recognisable colour in Arabic music: a semitone followed by a step and a half (100 + 300 cents). Heard everywhere from Aleppine mawwal to songs of travel.'
    },
    example: 'شائع جدًا في المواويل والقدود الحلبية'
  },
  {
    id: 'saba',
    ar: 'صبا',
    en: 'Saba',
    root: 200, // D4
    degrees: [0, 150, 300, 400, 700, 800, 1000, 1200],
    labels: ['D', 'E-', 'F', 'G♭', 'A', 'B♭', 'C', 'D'],
    family: { ar: 'عائلة صبا', en: 'Saba family' },
    mood: { ar: 'حزين، رثاء، ألم هادي', en: 'Sad, lamenting, quietly painful' },
    note: {
      ar: 'الجنس الأول بيجمع تون ربع (150) مع تون صغير (100) في أول أربع درجات، فاللون حزين مش موجود في أي سلم غربي.',
      en: 'The first four notes mix a three-quarter step (150) with a small second (100), a colour that exists in no Western scale.'
    },
    example: 'أشهر مقام في الرثاء والمواويل الحزينة'
  },
  {
    id: 'kurd',
    ar: 'كرد',
    en: 'Kurd',
    root: 200, // D4
    degrees: [0, 100, 300, 500, 700, 800, 1000, 1200],
    labels: ['D', 'E♭', 'F', 'G', 'A', 'B♭', 'C', 'D'],
    family: { ar: 'عائلة كرد', en: 'Kurd family' },
    mood: { ar: 'وقور، متأمل، حاد شوية', en: 'Solemn, reflective, a little stark' },
    note: {
      ar: 'نصف تون على أول درجة بيدّي طعم قريب من الصغير الغربي، بس بحركة عربية في النزول.',
      en: 'A semitone on the second degree gives a minor-ish sound, but the descending phrases move in an Arabic way.'
    },
    example: 'شائع في السماعي واللونجا'
  },
  {
    id: 'nahawand',
    ar: 'نهاوند',
    en: 'Nahawand',
    root: 200, // D4
    degrees: [0, 200, 300, 500, 700, 800, 1000, 1200],
    labels: ['D', 'E', 'F', 'G', 'A', 'B♭', 'C', 'D'],
    family: { ar: 'عائلة نهاوند', en: 'Nahawand family' },
    mood: { ar: 'حزن هادي، رومانسي', en: 'Gentle sorrow, romantic' },
    note: {
      ar: 'أقرب مقام للسلم الصغير الغربي، وعشان كده بيعجب الناس اللي جاية من الموسيقى الغربية — بس جنسه الثاني بيدي طعم مختلف.',
      en: 'The closest maqam to the Western minor scale, which is why it travels well — though its second jins still moves differently.'
    },
    example: '«أنا في انتظارك» — أم كلثوم (لون نهاوند)'
  },
  {
    id: 'ajam',
    ar: 'عجم',
    en: 'Ajam',
    root: -200, // B♭3
    degrees: [0, 200, 400, 500, 700, 900, 1100, 1200],
    labels: ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A', 'B♭'],
    family: { ar: 'عائلة عجم', en: 'Ajam family' },
    mood: { ar: 'مبهج، احتفالي، مشرق', en: 'Bright, celebratory, open' },
    note: {
      ar: 'زي الماجور الغربي بالظبط في الدرجات، بيستخدم في الأفراح والأغاني الوطنية.',
      en: 'Matches the Western major scale exactly; used for celebrations, anthems and bright openings.'
    },
    example: '«أهواك» — عبد الحليم حافظ (مطلع عجم)'
  },
  {
    id: 'jiharkah',
    ar: 'جهاركاه',
    en: 'Jiharkah',
    root: 500, // F4
    degrees: [0, 100, 400, 500, 700, 900, 1000, 1200],
    labels: ['F', 'G♭', 'A', 'B♭', 'C', 'D', 'E♭', 'F'],
    family: { ar: 'عائلة حجاز', en: 'Hijaz family' },
    mood: { ar: 'شجن مشرق، فخم', en: 'Luminous melancholy, grand' },
    note: {
      ar: 'حجاز على الرابعة (فا) وبعده جنس راست، صوته أعلى وأوسع من الحجاز العادي.',
      en: 'Hijaz on the fourth degree (F) with a Rast jins above: a wider, higher, more open sound than plain Hijaz.'
    },
    example: 'كثير في القدود والموشحات'
  },
  {
    id: 'sikah',
    ar: 'سيكاه',
    en: 'Sikah',
    root: 350, // E half-flat above middle C
    degrees: [0, 150, 350, 550, 650, 850, 1050, 1200],
    labels: ['E-', 'F', 'G', 'A', 'B♭', 'C', 'D', 'E-'],
    family: { ar: 'عائلة سيكاه', en: 'Sikah family' },
    mood: { ar: 'حميمي، دافئ، قريب', en: 'Intimate, warm, close to the ear' },
    note: {
      ar: 'الأساس نفسه نص تون بيمين — يعني المقام مبني على درجة مش موجودة على البيانو أصلًا. أحسن مثال يوضح ليه الآلات الغربية مش كفاية.',
      en: 'The tonic itself is a half-flat, a note the piano simply does not have. The clearest example of why equal-tempered Western instruments cannot carry this music.'
    },
    example: 'شائع في الأغاني الشعبية والمواويل'
  }
];

/* The 24 quarter-tone positions of the octave, named from C.
 * "+" = a quarter tone above the letter, so the ring can be read at a glance. */
window.NOTE_RING_24 = [
  'C', 'C+', 'D♭', 'D', 'D+', 'E♭', 'E', 'E+',
  'F', 'F+', 'G♭', 'G', 'G+', 'A♭', 'A', 'A+',
  'B♭', 'B', 'B+', 'C♭', 'C', 'C+', 'D♭', 'D'
];
