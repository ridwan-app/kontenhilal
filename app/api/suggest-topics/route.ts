import { NextRequest, NextResponse } from 'next/server';
import { formatGeminiError, getGeminiClient } from '@/lib/gemini-server';
import { CATEGORY_OPTIONS } from '@/lib/presets';
import { TopicIdea, TopicSource } from '@/lib/types';

const TOPICS_SCHEMA = {
  type: 'object',
  properties: {
    ideas: {
      type: 'array',
      description: 'Daftar 5 ide topik video dakwah/kisah Islami 9:16 yang punya potensi retensi tinggi dan mudah viral di FB Reels & YouTube Shorts.',
      items: {
        type: 'object',
        properties: {
          title: {
            type: 'string',
            description: 'Judul singkat topik (4-8 kata) yang memancing rasa ingin tahu dan cocok untuk akun @hilalfurqan.',
          },
          hook: {
            type: 'string',
            description: 'Ringkasan 1 kalimat sudut pandang / hook cerita yang menyentuh hati.',
          },
          category: {
            type: 'string',
            enum: [
              'kisah-sahabat',
              'hadits-pilihan',
              'doa-syafaat',
              'nasihat-hidup',
              'tadabbur-ayat',
              'sejarah-islam',
            ],
          },
          whyViral: {
            type: 'string',
            description: 'Alasan singkat (maks 10 kata) mengapa topik ini mudah ditonton ulang atau dibagikan.',
          },
        },
        required: ['title', 'hook', 'category', 'whyViral'],
      },
    },
  },
  required: ['ideas'],
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      category?: string;
      keyword?: string;
    };

    const categoryLabel =
      CATEGORY_OPTIONS.find((c) => c.id === body.category)?.label ?? 'Semua Niche Islami';
    const keyword = (body.keyword ?? '').trim();

    const ai = getGeminiClient();
    const sysPrompt =
      'Anda adalah periset konten dakwah Islami Indonesia untuk Facebook Reels dan YouTube Shorts (akun @hilalfurqan). ' +
      'Gunakan pencarian web untuk menemukan topik kisah sahabat, hadits populer, doa, atau pengingat hati yang sedang banyak dicari, mudah viral, dan memicu penonton membaca sampai selesai lalu membagikan atau berkomentar Aamiin. ' +
      'Hindari topik kontroversial, debat khilafiyah, atau clickbait menakut-nakuti. Berikan 5 ide berbeda dalam format JSON murni tanpa markdown.';

    const userPrompt =
      `Fokus kategori: ${categoryLabel}.\n` +
      (keyword ? `Kata kunci tambahan: ${keyword}.\n` : '') +
      'Rekomendasikan 5 ide topik kisah/hadits/nasihat Islami paling potensial untuk FB Reels & YouTube Shorts saat ini. ' +
      'Jawab dengan JSON objek { "ideas": [ { "title": "...", "hook": "...", "category": "kisah-sahabat|hadits-pilihan|doa-syafaat|nasihat-hidup|tadabbur-ayat|sejarah-islam", "whyViral": "..." } ] }.';

    let interaction;
    try {
      interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: sysPrompt,
        input: userPrompt,
        tools: [{ type: 'google_search' }],
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: TOPICS_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
      });
    } catch (firstErr) {
      const status =
        typeof firstErr === 'object' && firstErr !== null && 'status' in firstErr
          ? Number((firstErr as { status?: unknown }).status)
          : 0;
      const msg = firstErr instanceof Error ? firstErr.message.toLowerCase() : '';
      const isSchemaConflict =
        status === 400 && (msg.includes('response_format') || msg.includes('schema') || msg.includes('tool'));
      if (!isSchemaConflict) {
        throw firstErr;
      }
      interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: sysPrompt,
        input: userPrompt,
        tools: [{ type: 'google_search' }],
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
      });
    }

    const rawText = interaction.output_text?.trim() ?? '';
    if (!rawText) {
      return NextResponse.json(
        { error: 'AI tidak mengembalikan rekomendasi ide topik. Silakan coba lagi.' },
        { status: 502 }
      );
    }

    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        { error: 'Format jawaban ide topik belum valid. Silakan tekan Cari Ide Viral lagi.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(jsonMatch[0]) as { ideas?: TopicIdea[] };
    const ideas = Array.isArray(parsed.ideas) ? parsed.ideas.slice(0, 6) : [];
    if (ideas.length === 0) {
      return NextResponse.json(
        { error: 'Belum ditemukan ide topik yang cocok. Coba ubah kata kunci atau kategori.' },
        { status: 502 }
      );
    }

    // Extract grounded web citations for transparency
    const sourcesMap = new Map<string, TopicSource>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !sourcesMap.has(ann.url)) {
                sourcesMap.set(ann.url, { url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    return NextResponse.json({
      ideas,
      sources: Array.from(sourcesMap.values()).slice(0, 4),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
