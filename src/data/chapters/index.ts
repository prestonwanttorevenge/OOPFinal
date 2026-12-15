import type { ChapterMeta, Question } from '../../types/quiz';

export const CHAPTERS_META: ChapterMeta[] = [
  {
    id: 'C1',
    title: 'Chương 1: Class, Constructor, Const/Static & Con trỏ',
    subtitle: 'Lớp, hàm dựng/hủy, thuộc tính const/static, friend và quản lý bộ nhớ.',
    estimatedCount: 225,
    available: true,
  },
  {
    id: 'C2',
    title: 'Chương 2: Tham chiếu, Hàm, Scope & Ép kiểu',
    subtitle: 'Tham chiếu, tham số mặc định, phạm vi biến, sizeof và biểu thức C++.',
    estimatedCount: 148,
    available: true,
  },
  {
    id: 'C3',
    title: 'Chương 3: Kế thừa & Đa kế thừa',
    subtitle: 'Thứ tự gọi constructor/destructor, kích thước đối tượng và phạm vi kế thừa.',
    estimatedCount: 84,
    available: true,
  },
  {
    id: 'C4',
    title: 'Chương 4: Hàm ảo & Đa hình động',
    subtitle: 'Virtual method, virtual destructor, lớp trừu tượng và đa hình thời gian chạy.',
    estimatedCount: 19,
    available: true,
  },
  {
    id: 'C5',
    title: 'Chương 5: Nạp chồng toán tử (Operator Overloading)',
    subtitle: 'Đa năng hóa toán tử thành viên, hàm bạn, ép kiểu và toán tử new/delete.',
    estimatedCount: 83,
    available: true,
  },
  {
    id: 'C6',
    title: 'Chương 6: Template & Ngoại lệ (Exception Handling)',
    subtitle: 'Hàm/lớp khuôn mẫu (template) và cơ chế xử lý ngoại lệ try/catch/throw.',
    estimatedCount: 24,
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
