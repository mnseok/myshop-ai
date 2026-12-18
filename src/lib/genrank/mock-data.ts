import type {
  CategoryInfo,
  CategoryMatrixResponse,
  CategoryRankingsResponse,
  EntityDetailResponse,
  EntityGraphResponse,
  EntityHistoryResponse,
  EntityHit,
  MatrixSurface,
  RunsResponse,
} from './types';

export const AI_SURFACES: MatrixSurface[] = [
  { model_id: 'chatgpt', name: 'ChatGPT', role: 'global', weight: 0.28 },
  { model_id: 'naver_ai_briefing', name: '네이버 AI 브리핑', role: 'local', weight: 0.24 },
  { model_id: 'naver_ai_tab', name: '네이버 AI탭', role: 'local', weight: 0.18 },
  { model_id: 'claude', name: 'Claude', role: 'global', weight: 0.10 },
  { model_id: 'gemini', name: 'Gemini', role: 'global', weight: 0.10 },
  { model_id: 'google_ai_overview', name: '구글 AI 개요', role: 'search', weight: 0.10 },
];

export const MOCK_CATEGORIES: Record<string, CategoryInfo> = {
  'songdo-dental': { key: 'songdo-dental', name: '송도 치과·임플란트' },
  'gangnam-hair-salon': { key: 'gangnam-hair-salon', name: '강남 미용실·커트' },
  'gangnam-perm-clinic': { key: 'gangnam-perm-clinic', name: '강남 열펌·복구펌' },
  'yeonsu-ortho': { key: 'yeonsu-ortho', name: '연수 정형외과·통증' },
};

export const MOCK_RUNS: RunsResponse = {
  runs: [
    {
      id: 'run_2026_12_13',
      week_start: '2026-12-13',
      status: 'completed',
      completed_at: '2026-12-13T18:20:00+09:00',
    },
    {
      id: 'run_2026_12_06',
      week_start: '2026-12-06',
      status: 'completed',
      completed_at: '2026-12-06T18:15:00+09:00',
    },
  ],
};

export const MOCK_ENTITIES_SEARCH: EntityHit[] = [
  {
    id: 'ent_songdo_miso',
    slug: 'songdo-miso-dental',
    name: '송도 미소치과',
    type: 'local_business',
    aliases: ['미소치과', '송도 미소치과의원', '미소치과 송도점'],
    website: 'https://songdo-miso-dental.kr',
    region_id: 'reg_incheon_songdo',
    parent_entity_id: null,
    categories: [MOCK_CATEGORIES['songdo-dental']],
    score_summary: {
      inclusion_rate_4w: 0.67,
      trials_4w: 144,
      mentions_4w: 39,
      questions: 24,
    },
    match: { field: 'name', score: 0.98 },
  },
  {
    id: 'ent_gangnam_wonder',
    slug: 'gangnam-wonder-hair',
    name: '강남 원더헤어',
    type: 'local_business',
    aliases: ['원더헤어', '원더헤어 강남본점', '강남역 원더헤어'],
    website: 'https://wonderhair-gangnam.co.kr',
    region_id: 'reg_seoul_gangnam',
    parent_entity_id: null,
    categories: [
      MOCK_CATEGORIES['gangnam-hair-salon'],
      MOCK_CATEGORIES['gangnam-perm-clinic'],
    ],
    score_summary: {
      inclusion_rate_4w: 0.83,
      trials_4w: 168,
      mentions_4w: 61,
      questions: 28,
    },
    match: { field: 'name', score: 0.99 },
  },
  {
    id: 'ent_yeonsu_bareun',
    slug: 'yeonsu-bareun-ortho',
    name: '연수 바른정형외과',
    type: 'local_business',
    aliases: ['바른정형외과', '연수구 바른정형외과의원'],
    website: 'https://bareun-ortho.kr',
    region_id: 'reg_incheon_yeonsu',
    parent_entity_id: null,
    categories: [MOCK_CATEGORIES['yeonsu-ortho']],
    score_summary: {
      inclusion_rate_4w: 0.33,
      trials_4w: 120,
      mentions_4w: 9,
      questions: 20,
    },
    match: { field: 'name', score: 0.96 },
  },
];

interface MockEntityBundle {
  detail: EntityDetailResponse;
  graph: EntityGraphResponse;
  competitorGraph: EntityGraphResponse;
  history: EntityHistoryResponse;
  matrices: Record<string, CategoryMatrixResponse>;
}

export const MOCK_ENTITY_BUNDLES: Record<string, MockEntityBundle> = {
  ent_songdo_miso: {
    detail: {
      entity: {
        id: 'ent_songdo_miso',
        slug: 'songdo-miso-dental',
        name: '송도 미소치과',
        type: 'local_business',
        aliases: ['미소치과', '송도 미소치과의원'],
        website: 'https://songdo-miso-dental.kr',
        region_id: 'reg_incheon_songdo',
        parent_entity_id: null,
        categories: [MOCK_CATEGORIES['songdo-dental']],
        region: { id: 'reg_incheon_songdo', name: '인천 연수구 송도동' },
        score_summary: {
          inclusion_rate_4w: 0.67,
          trials_4w: 144,
          mentions_4w: 39,
          questions: 24,
        },
        models: [
          { model_id: 'chatgpt', trials: 24, mentions: 14, mean_rank: 2.8, cited: 5 },
          { model_id: 'naver_ai_briefing', trials: 24, mentions: 12, mean_rank: 3.1, cited: 7 },
          { model_id: 'naver_ai_tab', trials: 24, mentions: 0, mean_rank: null, cited: 0 },
          { model_id: 'claude', trials: 24, mentions: 0, mean_rank: null, cited: 0 },
          { model_id: 'gemini', trials: 24, mentions: 7, mean_rank: 4.5, cited: 2 },
          { model_id: 'google_ai_overview', trials: 24, mentions: 6, mean_rank: 4.2, cited: 3 },
        ],
        questions: [
          {
            id: 'q1',
            slug: 'songdo-implant-dentist',
            text: '송도에서 임플란트 잘하는 치과 추천해줘',
            inclusion_rate_4w: 0.78,
            mean_rank: 2.5,
          },
          {
            id: 'q2',
            slug: 'songdo-weekend-dentist',
            text: '인천 송도동 주말 진료하는 치과 어디가 좋아?',
            inclusion_rate_4w: 0.56,
            mean_rank: 3.4,
          },
          {
            id: 'q3',
            slug: 'songdo-root-canal-dentist',
            text: '송도 신도시 신경치료 통증 적은 치과',
            inclusion_rate_4w: 0.25,
            mean_rank: 5.1,
          },
          {
            id: 'q4',
            slug: 'songdo-wisdom-tooth-dentist',
            text: '송도 매복 사랑니 당일 발치 가능한 치과',
            inclusion_rate_4w: 0,
            mean_rank: null,
          },
        ],
        peers: [
          { id: 'ent_songdo_seoulbareun', slug: 'songdo-seoul-bareun', name: '송도 서울바른치과', rank: 1 },
          { id: 'ent_songdo_thewell', slug: 'songdo-thewell', name: '송도 더웰치과', rank: 2 },
          { id: 'ent_yeonsu_yonsei', slug: 'yeonsu-yonsei-smile', name: '연수 연세스마일치과', rank: 3 },
        ],
      },
    },
    graph: {
      scope: 'category',
      window: { to_week: '2026-12-13', weeks: 4 },
      co_mentions: [
        {
          id: 'ent_songdo_seoulbareun',
          slug: 'songdo-seoul-bareun',
          name: '송도 서울바른치과',
          answers: 29,
          questions: 18,
          surfaces: 6,
        },
        {
          id: 'ent_songdo_thewell',
          slug: 'songdo-thewell',
          name: '송도 더웰치과',
          answers: 21,
          questions: 15,
          surfaces: 5,
        },
        {
          id: 'ent_yeonsu_yonsei',
          slug: 'yeonsu-yonsei-smile',
          name: '연수 연세스마일치과',
          answers: 14,
          questions: 11,
          surfaces: 4,
        },
        {
          id: 'ent_songdo_plaza',
          slug: 'songdo-plaza-dental',
          name: '송도 플라자치과',
          answers: 9,
          questions: 7,
          surfaces: 3,
        },
      ],
      sources: [
        { domain: 'map.naver.com', type: 'directory', answers: 31, questions: 19, surfaces: 4 },
        { domain: 'modoodoc.com', type: 'review_platform', answers: 18, questions: 12, surfaces: 3 },
        { domain: 'blog.naver.com', type: 'blog', answers: 14, questions: 10, surfaces: 3 },
        { domain: 'place.map.kakao.com', type: 'directory', answers: 11, questions: 8, surfaces: 2 },
      ],
    },
    competitorGraph: {
      scope: 'category',
      window: { to_week: '2026-12-13', weeks: 4 },
      co_mentions: [],
      sources: [
        { domain: 'map.naver.com', type: 'directory', answers: 38, questions: 22, surfaces: 6 },
        { domain: 'gangnamunni.com', type: 'review_platform', answers: 24, questions: 15, surfaces: 5 },
        { domain: 'modoodoc.com', type: 'review_platform', answers: 22, questions: 14, surfaces: 5 },
        { domain: 'goodoc.co.kr', type: 'review_platform', answers: 19, questions: 12, surfaces: 4 },
        { domain: 'blog.naver.com', type: 'blog', answers: 17, questions: 11, surfaces: 4 },
        { domain: 'kakao.com', type: 'directory', answers: 14, questions: 9, surfaces: 3 },
      ],
    },
    history: {
      categories: [
        {
          category: 'songdo-dental',
          points: [
            { week_start: '2026-11-08', methodology_version: '1.4.0', rank: 4, total: 18 },
            { week_start: '2026-11-15', methodology_version: '1.4.0', rank: 3, total: 18 },
            { week_start: '2026-11-22', methodology_version: '1.4.0', rank: 3, total: 19 },
            { week_start: '2026-11-29', methodology_version: '1.4.0', rank: 2, total: 19 },
            { week_start: '2026-12-06', methodology_version: '2.0.0', rank: 2, total: 22 },
            { week_start: '2026-12-13', methodology_version: '2.0.0', rank: 4, total: 22 },
          ],
        },
      ],
    },
    matrices: {
      'songdo-dental': {
        surfaces: AI_SURFACES,
        rows: [
          {
            id: 'ent_songdo_seoulbareun',
            slug: 'songdo-seoul-bareun',
            name: '송도 서울바른치과',
            rank: 1,
            cells: [
              { model_id: 'chatgpt', trials: 24, mentions: 21 },
              { model_id: 'naver_ai_briefing', trials: 24, mentions: 20 },
              { model_id: 'naver_ai_tab', trials: 24, mentions: 18 },
              { model_id: 'claude', trials: 24, mentions: 12 },
              { model_id: 'gemini', trials: 24, mentions: 15 },
              { model_id: 'google_ai_overview', trials: 24, mentions: 16 },
            ],
          },
          {
            id: 'ent_songdo_thewell',
            slug: 'songdo-thewell',
            name: '송도 더웰치과',
            rank: 2,
            cells: [
              { model_id: 'chatgpt', trials: 24, mentions: 18 },
              { model_id: 'naver_ai_briefing', trials: 24, mentions: 17 },
              { model_id: 'naver_ai_tab', trials: 24, mentions: 14 },
              { model_id: 'claude', trials: 24, mentions: 9 },
              { model_id: 'gemini', trials: 24, mentions: 11 },
              { model_id: 'google_ai_overview', trials: 24, mentions: 10 },
            ],
          },
          {
            id: 'ent_yeonsu_yonsei',
            slug: 'yeonsu-yonsei-smile',
            name: '연수 연세스마일치과',
            rank: 3,
            cells: [
              { model_id: 'chatgpt', trials: 24, mentions: 16 },
              { model_id: 'naver_ai_briefing', trials: 24, mentions: 14 },
              { model_id: 'naver_ai_tab', trials: 24, mentions: 11 },
              { model_id: 'claude', trials: 24, mentions: 5 },
              { model_id: 'gemini', trials: 24, mentions: 9 },
              { model_id: 'google_ai_overview', trials: 24, mentions: 8 },
            ],
          },
          {
            id: 'ent_songdo_miso',
            slug: 'songdo-miso-dental',
            name: '송도 미소치과',
            rank: 4,
            pinned: true,
            cells: [
              { model_id: 'chatgpt', trials: 24, mentions: 14 },
              { model_id: 'naver_ai_briefing', trials: 24, mentions: 12 },
              { model_id: 'naver_ai_tab', trials: 24, mentions: 0 },
              { model_id: 'claude', trials: 24, mentions: 0 },
              { model_id: 'gemini', trials: 24, mentions: 7 },
              { model_id: 'google_ai_overview', trials: 24, mentions: 6 },
            ],
          },
        ],
      },
    },
  },

  ent_gangnam_wonder: {
    detail: {
      entity: {
        id: 'ent_gangnam_wonder',
        slug: 'gangnam-wonder-hair',
        name: '강남 원더헤어',
        type: 'local_business',
        aliases: ['원더헤어', '원더헤어 강남본점'],
        website: 'https://wonderhair-gangnam.co.kr',
        region_id: 'reg_seoul_gangnam',
        parent_entity_id: null,
        categories: [
          MOCK_CATEGORIES['gangnam-hair-salon'],
          MOCK_CATEGORIES['gangnam-perm-clinic'],
        ],
        region: { id: 'reg_seoul_gangnam', name: '서울 강남구 역삼동' },
        score_summary: {
          inclusion_rate_4w: 0.83,
          trials_4w: 168,
          mentions_4w: 61,
          questions: 28,
        },
        models: [
          { model_id: 'chatgpt', trials: 28, mentions: 20, mean_rank: 2.1, cited: 8 },
          { model_id: 'naver_ai_briefing', trials: 28, mentions: 18, mean_rank: 2.3, cited: 9 },
          { model_id: 'naver_ai_tab', trials: 28, mentions: 11, mean_rank: 3.4, cited: 4 },
          { model_id: 'claude', trials: 28, mentions: 0, mean_rank: null, cited: 0 },
          { model_id: 'gemini', trials: 28, mentions: 7, mean_rank: 3.8, cited: 2 },
          { model_id: 'google_ai_overview', trials: 28, mentions: 5, mean_rank: 4.0, cited: 3 },
        ],
        questions: [
          {
            id: 'q1',
            slug: 'gangnam-layered-cut',
            text: '강남역 근처 레이어드컷 잘하는 미용실',
            inclusion_rate_4w: 0.86,
            mean_rank: 1.8,
          },
          {
            id: 'q2',
            slug: 'gangnam-damage-perm',
            text: '강남 손상모 복구펌 전문 헤어샵 추천',
            inclusion_rate_4w: 0.72,
            mean_rank: 2.2,
          },
          {
            id: 'q3',
            slug: 'gangnam-mens-down-perm',
            text: '역삼동 남자 아이롱 다운펌 잘하는 곳',
            inclusion_rate_4w: 0.34,
            mean_rank: 4.5,
          },
          {
            id: 'q4',
            slug: 'gangnam-morning-hair',
            text: '강남 아침 9시 오픈 출근 전 드라이 미용실',
            inclusion_rate_4w: 0,
            mean_rank: null,
          },
        ],
        peers: [
          { id: 'ent_chahong_gangnam', slug: 'chahong-ardor-gangnam', name: '차홍아르더 강남점', rank: 1 },
          { id: 'ent_juno_gangnam', slug: 'juno-hair-gangnam', name: '준오헤어 강남우성점', rank: 3 },
          { id: 'ent_id_hair_gangnam', slug: 'id-hair-gangnam', name: '아이디헤어 강남점', rank: 4 },
        ],
      },
    },
    graph: {
      scope: 'category',
      window: { to_week: '2026-12-13', weeks: 4 },
      co_mentions: [
        {
          id: 'ent_chahong_gangnam',
          slug: 'chahong-ardor-gangnam',
          name: '차홍아르더 강남점',
          answers: 34,
          questions: 22,
          surfaces: 6,
        },
        {
          id: 'ent_juno_gangnam',
          slug: 'juno-hair-gangnam',
          name: '준오헤어 강남우성점',
          answers: 25,
          questions: 17,
          surfaces: 5,
        },
        {
          id: 'ent_id_hair_gangnam',
          slug: 'id-hair-gangnam',
          name: '아이디헤어 강남점',
          answers: 19,
          questions: 13,
          surfaces: 5,
        },
      ],
      sources: [
        { domain: 'place.naver.com', type: 'directory', answers: 27, questions: 19, surfaces: 5 },
        { domain: 'wonderhair-gangnam.co.kr', type: 'official', answers: 12, questions: 9, surfaces: 3 },
        { domain: 'instagram.com', type: 'social', answers: 15, questions: 11, surfaces: 3 },
      ],
    },
    competitorGraph: {
      scope: 'category',
      window: { to_week: '2026-12-13', weeks: 4 },
      co_mentions: [],
      sources: [
        { domain: 'place.naver.com', type: 'directory', answers: 34, questions: 22, surfaces: 6 },
        { domain: 'blog.naver.com', type: 'blog', answers: 26, questions: 17, surfaces: 5 },
        { domain: 'kakao.com', type: 'directory', answers: 18, questions: 13, surfaces: 4 },
        { domain: 'instagram.com', type: 'social', answers: 17, questions: 12, surfaces: 4 },
        { domain: 'youtube.com', type: 'video', answers: 15, questions: 9, surfaces: 3 },
      ],
    },
    history: {
      categories: [
        {
          category: 'gangnam-hair-salon',
          points: [
            { week_start: '2026-11-22', methodology_version: '2.0.0', rank: 5, total: 25 },
            { week_start: '2026-11-29', methodology_version: '2.0.0', rank: 4, total: 25 },
            { week_start: '2026-12-06', methodology_version: '2.0.0', rank: 3, total: 25 },
            { week_start: '2026-12-13', methodology_version: '2.0.0', rank: 2, total: 25 },
          ],
        },
        {
          category: 'gangnam-perm-clinic',
          points: [
            { week_start: '2026-11-22', methodology_version: '2.0.0', rank: 2, total: 16 },
            { week_start: '2026-11-29', methodology_version: '2.0.0', rank: 2, total: 16 },
            { week_start: '2026-12-06', methodology_version: '2.0.0', rank: 1, total: 16 },
            { week_start: '2026-12-13', methodology_version: '2.0.0', rank: 1, total: 16 },
          ],
        },
      ],
    },
    matrices: {
      'gangnam-hair-salon': {
        surfaces: AI_SURFACES,
        rows: [
          {
            id: 'ent_chahong_gangnam',
            slug: 'chahong-ardor-gangnam',
            name: '차홍아르더 강남점',
            rank: 1,
            cells: [
              { model_id: 'chatgpt', trials: 28, mentions: 24 },
              { model_id: 'naver_ai_briefing', trials: 28, mentions: 23 },
              { model_id: 'naver_ai_tab', trials: 28, mentions: 19 },
              { model_id: 'claude', trials: 28, mentions: 14 },
              { model_id: 'gemini', trials: 28, mentions: 18 },
              { model_id: 'google_ai_overview', trials: 28, mentions: 15 },
            ],
          },
          {
            id: 'ent_gangnam_wonder',
            slug: 'gangnam-wonder-hair',
            name: '강남 원더헤어',
            rank: 2,
            pinned: true,
            cells: [
              { model_id: 'chatgpt', trials: 28, mentions: 20 },
              { model_id: 'naver_ai_briefing', trials: 28, mentions: 18 },
              { model_id: 'naver_ai_tab', trials: 28, mentions: 11 },
              { model_id: 'claude', trials: 28, mentions: 0 },
              { model_id: 'gemini', trials: 28, mentions: 7 },
              { model_id: 'google_ai_overview', trials: 28, mentions: 5 },
            ],
          },
        ],
      },
      'gangnam-perm-clinic': {
        surfaces: AI_SURFACES,
        rows: [
          {
            id: 'ent_gangnam_wonder',
            slug: 'gangnam-wonder-hair',
            name: '강남 원더헤어',
            rank: 1,
            pinned: true,
            cells: [
              { model_id: 'chatgpt', trials: 20, mentions: 17 },
              { model_id: 'naver_ai_briefing', trials: 20, mentions: 16 },
              { model_id: 'naver_ai_tab', trials: 20, mentions: 14 },
              { model_id: 'claude', trials: 20, mentions: 0 },
              { model_id: 'gemini', trials: 20, mentions: 9 },
              { model_id: 'google_ai_overview', trials: 20, mentions: 8 },
            ],
          },
          {
            id: 'ent_juno_gangnam',
            slug: 'juno-hair-gangnam',
            name: '준오헤어 강남우성점',
            rank: 2,
            cells: [
              { model_id: 'chatgpt', trials: 20, mentions: 14 },
              { model_id: 'naver_ai_briefing', trials: 20, mentions: 13 },
              { model_id: 'naver_ai_tab', trials: 20, mentions: 10 },
              { model_id: 'claude', trials: 20, mentions: 6 },
              { model_id: 'gemini', trials: 20, mentions: 7 },
              { model_id: 'google_ai_overview', trials: 20, mentions: 6 },
            ],
          },
        ],
      },
    },
  },

  ent_yeonsu_bareun: {
    detail: {
      entity: {
        id: 'ent_yeonsu_bareun',
        slug: 'yeonsu-bareun-ortho',
        name: '연수 바른정형외과',
        type: 'local_business',
        aliases: ['바른정형외과', '연수구 바른정형외과의원'],
        website: 'https://bareun-ortho.kr',
        region_id: 'reg_incheon_yeonsu',
        parent_entity_id: null,
        categories: [MOCK_CATEGORIES['yeonsu-ortho']],
        region: { id: 'reg_incheon_yeonsu', name: '인천 연수구 옥련동' },
        score_summary: {
          inclusion_rate_4w: 0.33,
          trials_4w: 120,
          mentions_4w: 9,
          questions: 20,
        },
        models: [
          { model_id: 'chatgpt', trials: 20, mentions: 5, mean_rank: 6.4, cited: 1 },
          { model_id: 'naver_ai_briefing', trials: 20, mentions: 4, mean_rank: 5.8, cited: 2 },
          { model_id: 'naver_ai_tab', trials: 20, mentions: 0, mean_rank: null, cited: 0 },
          { model_id: 'claude', trials: 20, mentions: 0, mean_rank: null, cited: 0 },
          { model_id: 'gemini', trials: 20, mentions: 0, mean_rank: null, cited: 0 },
          { model_id: 'google_ai_overview', trials: 20, mentions: 0, mean_rank: null, cited: 0 },
        ],
        questions: [
          {
            id: 'q1',
            slug: 'yeonsu-manual-therapy',
            text: '인천 연수구 도수치료 잘하는 정형외과',
            inclusion_rate_4w: 0.42,
            mean_rank: 5.5,
          },
          {
            id: 'q2',
            slug: 'yeonsu-disc-clinic',
            text: '연수동 허리 디스크 비수술 정형외과 추천',
            inclusion_rate_4w: 0.25,
            mean_rank: 6.2,
          },
          {
            id: 'q3',
            slug: 'yeonsu-night-ortho',
            text: '연수구 평일 야간 진료 정형외과 어디 있나요',
            inclusion_rate_4w: 0,
            mean_rank: null,
          },
          {
            id: 'q4',
            slug: 'yeonsu-shoulder-clinic',
            text: '옥련동 회전근개 어깨 통증 체외충격파 병원',
            inclusion_rate_4w: 0,
            mean_rank: null,
          },
        ],
        peers: [
          { id: 'ent_yeonsu_himchan', slug: 'yeonsu-himchan', name: '연수 힘찬정형외과', rank: 1 },
          { id: 'ent_songdo_madi', slug: 'songdo-yonsei-madi', name: '송도 연세마디병원', rank: 2 },
        ],
      },
    },
    graph: {
      scope: 'category',
      window: { to_week: '2026-12-13', weeks: 4 },
      co_mentions: [
        {
          id: 'ent_yeonsu_himchan',
          slug: 'yeonsu-himchan',
          name: '연수 힘찬정형외과',
          answers: 23,
          questions: 16,
          surfaces: 5,
        },
        {
          id: 'ent_songdo_madi',
          slug: 'songdo-yonsei-madi',
          name: '송도 연세마디병원',
          answers: 19,
          questions: 14,
          surfaces: 5,
        },
        {
          id: 'ent_incheon_catholic',
          slug: 'incheon-catholic-ortho',
          name: '인천 가톨릭관동정형외과',
          answers: 11,
          questions: 8,
          surfaces: 3,
        },
      ],
      sources: [
        { domain: 'hidoc.co.kr', type: 'medical_portal', answers: 22, questions: 15, surfaces: 4 },
        { domain: 'map.naver.com', type: 'directory', answers: 17, questions: 12, surfaces: 3 },
        { domain: 'goodoc.co.kr', type: 'review_platform', answers: 10, questions: 7, surfaces: 2 },
      ],
    },
    competitorGraph: {
      scope: 'category',
      window: { to_week: '2026-12-13', weeks: 4 },
      co_mentions: [],
      sources: [
        { domain: 'hidoc.co.kr', type: 'medical_portal', answers: 28, questions: 18, surfaces: 5 },
        { domain: 'modoodoc.com', type: 'review_platform', answers: 20, questions: 14, surfaces: 4 },
        { domain: 'blog.naver.com', type: 'blog', answers: 16, questions: 11, surfaces: 4 },
        { domain: 'map.naver.com', type: 'directory', answers: 15, questions: 10, surfaces: 3 },
        { domain: 'kakao.com', type: 'directory', answers: 11, questions: 7, surfaces: 3 },
      ],
    },
    history: {
      categories: [
        {
          category: 'yeonsu-ortho',
          points: [
            { week_start: '2026-12-13', methodology_version: '2.0.0', rank: null, total: 20 },
          ],
        },
      ],
    },
    matrices: {
      'yeonsu-ortho': {
        surfaces: AI_SURFACES,
        rows: [
          {
            id: 'ent_yeonsu_himchan',
            slug: 'yeonsu-himchan',
            name: '연수 힘찬정형외과',
            rank: 1,
            cells: [
              { model_id: 'chatgpt', trials: 20, mentions: 16 },
              { model_id: 'naver_ai_briefing', trials: 20, mentions: 17 },
              { model_id: 'naver_ai_tab', trials: 20, mentions: 14 },
              { model_id: 'claude', trials: 20, mentions: 8 },
              { model_id: 'gemini', trials: 20, mentions: 10 },
              { model_id: 'google_ai_overview', trials: 20, mentions: 9 },
            ],
          },
          {
            id: 'ent_yeonsu_bareun',
            slug: 'yeonsu-bareun-ortho',
            name: '연수 바른정형외과',
            rank: null,
            pinned: true,
            cells: [
              { model_id: 'chatgpt', trials: 20, mentions: 5 },
              { model_id: 'naver_ai_briefing', trials: 20, mentions: 4 },
              { model_id: 'naver_ai_tab', trials: 20, mentions: 0 },
              { model_id: 'claude', trials: 20, mentions: 0 },
              { model_id: 'gemini', trials: 20, mentions: 0 },
              { model_id: 'google_ai_overview', trials: 20, mentions: 0 },
            ],
          },
        ],
      },
    },
  },
};

export const MOCK_CATEGORY_RANKINGS: Record<string, CategoryRankingsResponse> = {
  'songdo-dental': {
    category: MOCK_CATEGORIES['songdo-dental'],
    rankings: [
      {
        id: 'ent_songdo_seoulbareun',
        slug: 'songdo-seoul-bareun',
        name: '송도 서울바른치과',
        rank: 1,
        inclusion_rate_4w: 0.94,
        region: '인천 연수구 송도동',
      },
      {
        id: 'ent_songdo_thewell',
        slug: 'songdo-thewell',
        name: '송도 더웰치과',
        rank: 2,
        inclusion_rate_4w: 0.85,
        region: '인천 연수구 송도동',
      },
      {
        id: 'ent_yeonsu_yonsei',
        slug: 'yeonsu-yonsei-smile',
        name: '연수 연세스마일치과',
        rank: 3,
        inclusion_rate_4w: 0.74,
        region: '인천 연수구 동춘동',
      },
    ],
  },
  'gangnam-hair-salon': {
    category: MOCK_CATEGORIES['gangnam-hair-salon'],
    rankings: [
      {
        id: 'ent_chahong_gangnam',
        slug: 'chahong-ardor-gangnam',
        name: '차홍아르더 강남점',
        rank: 1,
        inclusion_rate_4w: 0.96,
        region: '서울 강남구 역삼동',
      },
      {
        id: 'ent_gangnam_wonder',
        slug: 'gangnam-wonder-hair',
        name: '강남 원더헤어',
        rank: 2,
        inclusion_rate_4w: 0.83,
        region: '서울 강남구 역삼동',
      },
      {
        id: 'ent_juno_gangnam',
        slug: 'juno-hair-gangnam',
        name: '준오헤어 강남우성점',
        rank: 3,
        inclusion_rate_4w: 0.79,
        region: '서울 강남구 서초동',
      },
    ],
  },
  'yeonsu-ortho': {
    category: MOCK_CATEGORIES['yeonsu-ortho'],
    rankings: [
      {
        id: 'ent_yeonsu_himchan',
        slug: 'yeonsu-himchan',
        name: '연수 힘찬정형외과',
        rank: 1,
        inclusion_rate_4w: 0.89,
        region: '인천 연수구 청학동',
      },
      {
        id: 'ent_songdo_madi',
        slug: 'songdo-yonsei-madi',
        name: '송도 연세마디병원',
        rank: 2,
        inclusion_rate_4w: 0.81,
        region: '인천 연수구 송도동',
      },
      {
        id: 'ent_incheon_catholic',
        slug: 'incheon-catholic-ortho',
        name: '인천 가톨릭관동정형외과',
        rank: 3,
        inclusion_rate_4w: 0.65,
        region: '인천 연수구 연수동',
      },
    ],
  },
};

export function inferMockCategoryKeyFromQuery(query: string): string {
  const normalized = query.trim().toLowerCase();
  if (normalized.includes('미용') || normalized.includes('헤어') || normalized.includes('펌')) {
    return 'gangnam-hair-salon';
  }
  if (normalized.includes('정형') || normalized.includes('통증') || normalized.includes('디스크')) {
    return 'yeonsu-ortho';
  }
  return 'songdo-dental';
}
