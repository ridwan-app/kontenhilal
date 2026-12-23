import { NextRequest, NextResponse } from 'next/server';
import { formatGeminiError, getGeminiClient } from '@/lib/gemini-server';
import { CATEGORY_OPTIONS } from '@/lib/presets';
import { AiGeneratedPayload } from '@/lib/types';

const SCRIPT_SCHEMA = {
  type: 'object',
  properties: {
    titleLine1: {
      type: 'string',
      description: 'Baris 1 judul banner kuning emas (huruf kapital, singkat 2-4 kata, boleh sertakan ﷺ jika menyebut Rasulullah).',
    },
    titleLine2: {
      type: 'string',
      description: 'Baris 2 judul banner kuning emas (huruf kapital, singkat 3-5 kata yang memancing rasa ingin tahu).',
    },
    openingCard: {
      type: 'string',
      description: 'Paragraf pembuka kartu putih pertama (35-48 kata), bercerita hangat dan jelas.',
    },
    bridgeText: {
      type: 'string',
      description: 'Kalimat jembatan singkat (5-9 kata) yang tampil langsung di atas video sebelum kutipan, gunakan \\n untuk jeda baris bila pas.',
    },
    quoteCard: {
      type: 'string',
      description: 'Inti sabda Rasulullah ﷺ, kutipan hadits, atau terjemahan ayat yang akurat dan menyentuh (20-38 kata, tanpa tanda kutip di luar).',
    },
    quoteSource: {
      type: 'string',
      description: 'Rujukan sumber shahih dalam tanda kurung, misal (HR. Bukhari no 6305 & Muslim no 199) atau (QS. Al-Insyirah: 5-6). Jika berupa nasihat ulama sebutkan tokohnya secara jujur.',
    },
    closingCard: {
      type: 'string',
      description: 'Paragraf penutup kartu putih ketiga berisi hikmah praktis dan pengingat lembut (24-38 kata).',
    },
    youtubeTitle: {
      type: 'string',
      description: 'Judul singkat menarik untuk YouTube Shorts / FB Reels diakhiri #shorts.',
    },
    caption: {
      type: 'string',
      description: 'Caption singkat siap posting (2-3 kalimat) yang mengundang interaksi doa atau refleksi positif tanpa clickbait berlebihan.',
    },
    hashtags: {
      type: 'array',
      items: { type: 'string' },
      description: 'Daftar 6-8 hashtag relevan untuk Reels & Shorts diawali tanda # (sertakan #hilalfurqan).',
    },
    tags: {
      type: 'array',
      items: { type: 'string' },
      description: 'Daftar 8-12 kata kunci SEO (tanpa tanda #) untuk kolom Tags YouTube Studio.',
    },
    recommendedTopSceneId: {
      type: 'string',
      enum: ['majelis-cahaya', 'masjid-fajar', 'malam-lentera', 'oase-gurun'],
      description: 'Pilih adegan sinematik bagian atas paling cocok: majelis-cahaya (kisah sahabat/Rasulullah ﷺ/doa syafaat), masjid-fajar (nasihat subuh/ilmu/akhlak), malam-lentera (doa malam/sedekah/muhasabah/quran), atau oase-gurun (ujian/sabar/perjalanan hijrah).',
    },
    sceneImagePrompt: {
      type: 'string',
      description: 'Prompt bahasa Inggris sinematik realistis (1-2 kalimat) untuk adegan bagian atas tanpa menampilkan wajah Rasulullah ﷺ.',
    },
  },
  required: [
    'titleLine1',
    'titleLine2',
    'openingCard',
    'bridgeText',
    'quoteCard',
    'quoteSource',
    'closingCard',
    'youtubeTitle',
    'caption',
    'hashtags',
    'tags',
    'recommendedTopSceneId',
    'sceneImagePrompt',
  ],
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      topic?: string;
      category?: string;
      styleNote?: string;
    };

    const topic = (body.topic ?? '').trim();
    if (topic.length < 4) {
      return NextResponse.json(
        { error: 'Topik kisah atau nasihat harus minimal 4 karakter.' },
        { status: 400 }
      );
    }

    const categoryLabel =
      CATEGORY_OPTIONS.find((c) => c.id === body.category)?.label ?? 'Kisah & Hadits Pilihan';
    const styleNote = (body.styleNote ?? '').trim();

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Anda adalah penulis naskah dakwah Islami profesional berbahasa Indonesia untuk akun @hilalfurqan di Facebook Reels dan YouTube Shorts (durasi 12–15 detik dibaca dalam sekali pandang). ' +
        'Susun naskah dengan struktur tepat 5 bagian agar mudah dibaca, menyentuh hati, dan mendorong penonton membaca ulang (loop retention). ' +
        'Sangat penting: hanya cantumkan rujukan hadits atau ayat yang Anda yakini benar dan terkenal keshahihannya; jika kurang yakin nomor hadits spesifiknya, tulis perawi saja tanpa mengarang nomor (misal: "HR. Bukhari & Muslim" atau "QS. Al-Baqarah: 286"). ' +
        'Sertakan juga hashtags (dengan #hilalfurqan) dan tags kata kunci SEO YouTube Studio yang relevan. Gunakan bahasa Indonesia yang santun, mengalir, dan natural. Jangan melebihi batas kata agar semua kartu muat rapi di layar 9:16.',
      input:
        `Kategori: ${categoryLabel}\n` +
        `Topik / permintaan: ${topic}\n` +
        (styleNote ? `Catatan tambahan: ${styleNote}\n` : '') +
        'Buat naskah lengkap sesuai schema JSON.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SCRIPT_SCHEMA,
      },
      generation_config: {
        thinking_level: 'low',
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: 'AI tidak mengembalikan teks naskah. Silakan coba ulangi.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as AiGeneratedPayload;
    return NextResponse.json({ data: parsed });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
