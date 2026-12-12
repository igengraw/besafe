// Human-readable labels for database enum values, localized by the active UI language.
const LABELS = {
  en: {
    not_sure: 'Not sure', drink_spiking: 'Drink spiking', sexual_violence: 'Sexual violence',
    school_university: 'School / university', leisure_nightlife: 'Leisure / nightlife',
    abuse_of_power: 'Abuse of power', personal_conflict: 'Personal conflict',
    public_space: 'Public space', workplace: 'Workplace', transport: 'Transport',
    relationship: 'Relationship', medical: 'Medical', home: 'Home', online: 'Online',
    harassment: 'Harassment', stalking: 'Stalking', physical: 'Physical', threat: 'Threat',
    emotional: 'Emotional', known: 'Known', unknown: 'Unknown', none: 'None', other: 'Other',
  },
  ru: {
    not_sure: 'Не уверена / не уверен', drink_spiking: 'Подмешивание веществ в напиток',
    sexual_violence: 'Сексуальное насилие', school_university: 'Школа / университет',
    leisure_nightlife: 'Досуг / ночная жизнь', abuse_of_power: 'Злоупотребление властью',
    personal_conflict: 'Личный конфликт', public_space: 'Общественное место',
    workplace: 'Рабочее место', transport: 'Транспорт', relationship: 'Отношения',
    medical: 'Медицинское учреждение', home: 'Дом', online: 'Онлайн',
    harassment: 'Домогательства', stalking: 'Преследование', physical: 'Физическое воздействие',
    threat: 'Угрозы', emotional: 'Психологическое давление', known: 'Знакомый человек',
    unknown: 'Незнакомый человек', none: 'Нет', other: 'Другое',
  },
  kk: {
    not_sure: 'Нақты білмеймін', drink_spiking: 'Сусынға зиянды зат қосу',
    sexual_violence: 'Жыныстық зорлық-зомбылық', school_university: 'Мектеп / университет',
    leisure_nightlife: 'Демалыс / түнгі өмір', abuse_of_power: 'Билікті теріс пайдалану',
    personal_conflict: 'Жеке жанжал', public_space: 'Қоғамдық орын',
    workplace: 'Жұмыс орны', transport: 'Көлік', relationship: 'Қарым-қатынас',
    medical: 'Медициналық мекеме', home: 'Үй', online: 'Интернетте',
    harassment: 'Қудалау', stalking: 'Ізіне түсу', physical: 'Физикалық күш көрсету',
    threat: 'Қоқан-лоқы', emotional: 'Психологиялық қысым', known: 'Таныс адам',
    unknown: 'Бейтаныс адам', none: 'Жоқ', other: 'Басқа',
  },
}

export const label = (code) => {
  if (!code) return LABELS[document.documentElement.lang]?.not_sure || LABELS.en.not_sure
  const language = document.documentElement.lang in LABELS ? document.documentElement.lang : 'en'
  return LABELS[language][code] || LABELS.en[code] || code.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
}

export const categoryLabel = (code) => label(code)
