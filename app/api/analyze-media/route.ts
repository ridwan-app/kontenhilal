import { NextRequest, NextResponse } from 'next/server';
import { formatGeminiError, getGeminiClient } from '@/lib/gemini-server';
import { CATEGORY_OPTIONS } from '@/lib/presets';
import { AiGeneratedPayload } from '@/lib/types';

const ANALYZE_SCHEMA = {
  type: 'object',
  properties: {
    visualMood: {
      type: 'string',
      description: 'Deskripsi singkat 1 kalimat dalam bahasa Indonesia tentang suasana, pencahayaan, dan objek utama pada video/gambar latar.',
    },
    recommendedThemeId: {
      type: 'string',
      enum: ['emas-klasik', 'malam-zamrud', 'krem-hangat', 'fajar-biru'],
      description: 'Tema warna kartu paling serasi dengan pencahayaan latar.',
    },
    recommendedTopSceneId: {
      type: 'string',
      enum: ['majelis-cahaya', 'masjid-fajar', 'malam-lentera', 'oase-gurun'],
      description: 'Adegan realistis sinematik bagian atas paling serasi dengan cerita dan suasana video latar.',
    },
    sceneImagePrompt: {
      type: 'string',
      description: 'Prompt bahasa Inggris sinematik realistis untuk membuat ilustrasi tambahan tanpa wajah Rasulullah ﷺ.',
    },
    recommendedScrim: {
      type: 'number',
      description: 'Nilai kegelapan lapisan overlay (0.28 sampai 0.65) agar teks putih dan kartu mudah dibaca di atas latar ini.',
    },
    titleLine1: { type: 'string' },
    titleLine2: { type: 'string' },
    openingCard: { type: 'string' },
    bridgeText: { type: 'string' },
    quoteCard: { type: 'string' },
    quoteSource: { type: 'string' },
    closingCard: { type: 'string' },
    youtubeTitle: { type: 'string' },
    caption: { type: 'string' },
    hashtags: {
      type: 'array',
      items: { type: 'string' },
    },
    tags: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: [
    'visualMood',
    'recommendedThemeId',
    'recommendedTopSceneId',
    'sceneImagePrompt',
    'recommendedScrim',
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
  ],
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      imageBase64?: string;
      mimeType?: string;
      category?: string;
      hint?: string;
    };

    const imageBase64 = (body.imageBase64 ?? '').trim();
    if (!imageBase64) {
      return NextResponse.json(
        { error: 'Cuplikan frame video atau gambar latar tidak ditemukan.' },
        { status: 400 }
      );
    }

    if (imageBase64.length > 6_000_000) {
      return NextResponse.json(
        { error: 'Ukuran gambar cuplikan terlalu besar. Coba unggah media yang lebih ringkas.' },
        { status: 413 }
      );
    }

    const mimeType = body.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
    const categoryLabel =
      CATEGORY_OPTIONS.find((c) => c.id === body.category)?.label ?? 'Kisah & Hadits Pilihan';
    const hint = (body.hint ?? '').trim();

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Anda adalah direktur kreatif sekaligus penulis naskah dakwah Islami untuk Facebook Reels & YouTube Shorts. ' +
        'Tugas Anda: amati cuplikan video/gambar latar yang diunggah pengguna, kenali suasananya (warna cahaya, waktu, nuansa emosional, latar tempat), ' +
        'lalu rekomendasikan tema kartu (`emas-klasik` untuk cahaya hangat/emas/klasik, `malam-zamrud` untuk malam/gelap/hijau, `krem-hangat` untuk pasir/sore lembut, `fajar-biru` untuk biru/langit/hujan/sejuk), ' +
        'tingkat kegelapan scrim (0.28–0.65), dan susun 1 paket naskah Islami yang sangat selaras dengan visual tersebut. ' +
        'Jaga panjang teks ringkas (openingCard 32–46 kata, quoteCard 18–36 kata, closingCard 22–36 kata) agar muat rapi di layar vertikal 9:16. ' +
        'Untuk rujukan hadits/ayat, hanya cantumkan nomor jika sangat yakin akurat; jika tidak yakin nomor spesifiknya, sebutkan perawi umum saja tanpa mengarang nomor.',
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: imageBase64,
        },
        {
          type: 'text',
          text:
            `Kategori konten yang diinginkan: ${categoryLabel}.\n` +
            (hint ? `Arah tema tambahan dari pengguna: ${hint}.\n` : '') +
            'Analisis visual video latar ini dan buatkan naskah Reels siap tayang sesuai schema JSON.',
        },
      ],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ANALYZE_SCHEMA,
      },
      generation_config: {
        thinking_level: 'low',
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: 'AI tidak mengembalikan hasil analisis media. Silakan coba lagi.' },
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
