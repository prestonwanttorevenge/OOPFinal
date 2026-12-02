import type { ChapterMeta, Question } from '../../types/quiz';

export const CHAPTERS_META: ChapterMeta[] = [
  {
    id: 'C1',
    title: 'Chương 1: Class, Constructor, Operator & Con trỏ',
    subtitle: 'Lớp, hàm dựng/hủy, nạp chồng toán tử, const/static, friend và quản lý bộ nhớ.',
    estimatedCount: 211,
    available: true,
  },
  {
    id: 'C2',
    title: 'Chương 2: Tham chiếu, Forward & Ép kiểu',
    subtitle: 'Khai báo tiền định, tham chiếu const/non-const và chuyển đổi kiểu giữa các lớp.',
    estimatedCount: 112,
    available: true,
  },
  {
    id: 'C3',
    title: 'Chương 3: Kế thừa & Đa kế thừa',
    subtitle: 'Thứ tự gọi constructor/destructor, kích thước đối tượng và phạm vi kế thừa.',
    estimatedCount: 169,
    available: true,
  },
  {
    id: 'C4',
    title: 'Chương 4: Hàm ảo & Đa hình động',
    subtitle: 'Virtual method, vtable, lớp trừu tượng và ép kiểu con trỏ cơ sở.',
    estimatedCount: 89,
    available: true,
  },
  {
    id: 'C5',
    title: 'Chương 5: Virtual Inheritance & Diamond Problem',
    subtitle: 'Kế thừa ảo, giải quyết xung đột thành viên và thứ tự khởi tạo lớp cơ sở ảo.',
    estimatedCount: 41,
    available: true,
  },
  {
    id: 'C6',
    title: 'Chương 6 & Đề tổng hợp (Test 3)',
    subtitle: 'Tổng hợp bẫy thực chiến cuối kỳ & câu hỏi phân loại nâng cao.',
    estimatedCount: 9,
    available: true,
  },
];

export async function loadChapterQuestions(chapterId: string): Promise<Question[]> {
  switch (chapterId.toUpperCase()) {
    case 'C1': {
      const mod = await import('./c1.json');
      return mod.default as Question[];
    }
    case 'C2': {
      const mod = await import('./c2.json');
      return mod.default as Question[];
    }
    case 'C3': {
      const mod = await import('./c3.json');
      return mod.default as Question[];
    }
    case 'C4': {
      const mod = await import('./c4.json');
      return mod.default as Question[];
    }
    case 'C5': {
      const mod = await import('./c5.json');
      return mod.default as Question[];
    }
    case 'C6': {
      const mod = await import('./c6.json');
      return mod.default as Question[];
    }
    default:
      return [];
  }
}

export async function loadAllChapters(): Promise<Question[]> {
  const chunks = await Promise.all(
    CHAPTERS_META.map((ch) => loadChapterQuestions(ch.id).catch(() => [] as Question[]))
  );
  return chunks.flat();
}
