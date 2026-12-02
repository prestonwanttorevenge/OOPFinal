import type { ChapterMeta, Question } from '../../types/quiz';

export const CHAPTERS_META: ChapterMeta[] = [
  {
    id: 'C1',
    title: 'Chương 1: Class, Constructor, Operator & Con trỏ',
    subtitle: 'Trọng tâm lớp, hàm dựng/hủy, nạp chồng toán tử, const/static, friend và quản lý bộ nhớ.',
    estimatedCount: 211,
    available: true,
  },
  {
    id: 'C2',
    title: 'Chương 2: Tham chiếu, Forward & Ép kiểu',
    subtitle: 'Khai báo tiền định, tham chiếu const/non-const và chuyển đổi kiểu giữa các lớp.',
    estimatedCount: 120,
    available: false,
  },
  {
    id: 'C3',
    title: 'Chương 3: Kế thừa & Đa kế thừa',
    subtitle: 'Thứ tự gọi constructor/destructor, kích thước đối tượng và phạm vi kế thừa.',
    estimatedCount: 173,
    available: false,
  },
  {
    id: 'C4',
    title: 'Chương 4: Hàm ảo & Đa hình động',
    subtitle: 'Virtual method, vtable, pure virtual class và ép kiểu con trỏ cơ sở.',
    estimatedCount: 91,
    available: false,
  },
  {
    id: 'C5',
    title: 'Chương 5: Virtual Inheritance & Diamond Problem',
    subtitle: 'Kế thừa ảo, giải quyết xung đột thành viên và thứ tự khởi tạo lớp cơ sở ảo.',
    estimatedCount: 45,
    available: false,
  },
  {
    id: 'C6',
    title: 'Chương 6 & Đề tổng hợp (Test 3)',
    subtitle: 'Tổng hợp bẫy thực chiến cuối kỳ & câu hỏi phân loại nâng cao.',
    estimatedCount: 11,
    available: false,
  },
];

export async function loadChapterQuestions(chapterId: string): Promise<Question[]> {
  switch (chapterId.toUpperCase()) {
    case 'C1': {
      const mod = await import('./c1.json');
      return mod.default as Question[];
    }
    default:
      return [];
  }
}
