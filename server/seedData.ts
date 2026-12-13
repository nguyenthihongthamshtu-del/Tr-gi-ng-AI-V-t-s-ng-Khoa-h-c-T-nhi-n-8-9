import type { AiSystemConfig, Exam, Lesson, Question, StudyMaterial } from '../src/types.ts';

export const DEFAULT_AI_CONFIG: AiSystemConfig = {
  coAiPrompt:
    'Em hãy xưng "Cô" và gọi học sinh là "em". Giọng điệu dịu dàng, ân cần, khích lệ tinh thần tự học, giải thích sinh học gắn liền đời sống thực tế.',
  strictScopeGuard: true,
  allowImageAnalysis: true,
  modelName: 'gemini-4-hydrogen',
};

export const INITIAL_LESSONS: Lesson[] = [
  // ================= LỚP 8 - PHẦN VẬT SỐNG (KẾT NỐI TRI THỨC) =================
  {
    id: 'khtn8-bai30',
    grade: 8,
    chapter: 'Chương VII: Sinh học cơ thể người',
    lessonNumber: 30,
    title: 'Bài 30: Khái quát về cơ thể người',
    summary:
      'Cơ thể người là một khối thống nhất gồm nhiều hệ cơ quan phối hợp hoạt động nhịp nhàng dưới sự điều khiển của hệ thần kinh và hệ nội tiết.',
    theorySections: [
      {
        heading: '1. Các cấp độ tổ chức trong cơ thể người',
        points: [
          'Cơ thể người được cấu tạo theo thứ tự: Tế bào → Mô → Cơ quan → Hệ cơ quan → Cơ thể.',
          'Các hệ cơ quan chính: Hệ vận động, Hệ tiêu hóa, Hệ tuần hoàn, Hệ hô hấp, Hệ bài tiết, Hệ thần kinh và các giác quan, Hệ nội tiết, Hệ sinh dục.',
        ],
      },
      {
        heading: '2. Sự phối hợp hoạt động của các cơ quan',
        points: [
          'Mỗi hệ cơ quan đảm nhận một chức năng sinh lí riêng nhưng luôn liên hệ mật thiết với nhau.',
          'Ví dụ: Khi chạy bộ, hệ vận động co cơ cần nhiều năng lượng → hệ hô hấp tăng nhịp thở lấy O2 → hệ tuần hoàn tăng nhịp tim vận chuyển máu giàu O2 và chất dinh dưỡng.',
        ],
      },
    ],
    imageUrl: '/src/assets/images/grade8_human_biology_1797044336751.jpg',
    imageCaption: 'Minh họa các hệ cơ quan phối hợp hoạt động trong cơ thể người (KHTN 8)',
    mindMap: [
      { id: 'n1', title: 'Cấp độ tổ chức', children: ['Tế bào', 'Mô', 'Cơ quan', 'Hệ cơ quan'] },
      { id: 'n2', title: '8 Hệ cơ quan chính', children: ['Vận động & Tiêu hóa', 'Tuần hoàn & Hô hấp', 'Bài tiết & Sinh dục', 'Thần kinh & Nội tiết'] },
      { id: 'n3', title: 'Nguyên tắc hoạt động', children: ['Thống nhất', 'Phối hợp nhịp nhàng', 'Điều hòa thần kinh - thể dịch'] },
    ],
    glossary: [
      { term: 'Hệ cơ quan', definition: 'Tập hợp nhiều cơ quan cùng phối hợp thực hiện một chức năng sống nhất định của cơ thể.' },
      { term: 'Cân bằng nội môi', definition: 'Trạng thái ổn định của môi trường bên trong cơ thể giúp tế bào hoạt động bình thường.' },
    ],
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'khtn8-bai31',
    grade: 8,
    chapter: 'Chương VII: Sinh học cơ thể người',
    lessonNumber: 31,
    title: 'Bài 31: Hệ vận động ở người',
    summary:
      'Hệ vận động gồm bộ xương và hệ cơ, giúp nâng đỡ, bảo vệ các nội quan và thực hiện các cử động di chuyển.',
    theorySections: [
      {
        heading: '1. Cấu tạo và chức năng bộ xương & hệ cơ',
        points: [
          'Bộ xương người trưởng thành gồm khoảng 206 xương chia làm 3 phần: xương đầu, xương thân, xương chi.',
          'Thành phần hóa học của xương gồm chất hữu cơ (tạo độ dẻo dai) và chất khoáng (chủ yếu calcium tạo độ cứng chắc).',
          'Cơ bám vào xương nhờ gân; khi cơ co làm xương cử động quanh khớp theo nguyên tắc đòn bẩy.',
        ],
      },
      {
        heading: '2. Bảo vệ hệ vận động và phòng chống cong vẹo cột sống',
        points: [
          'Rèn luyện thể dục thể thao đều đặn, ăn đủ chất dinh dưỡng (calcium, vitamin D).',
          'Ngồi học đúng tư thế, đeo cặp đều hai vai để phòng tránh cong vẹo cột sống học đường.',
          'Sơ cứu đúng cách khi bị gãy xương: cố định tạm thời chỗ xương gãy bằng nẹp trước khi đưa tới cơ sở y tế.',
        ],
      },
    ],
    imageUrl: '/src/assets/images/grade8_human_biology_1797044336751.jpg',
    imageCaption: 'Sơ đồ hệ vận động và phối hợp cơ quan trong cơ thể người',
    mindMap: [
      { id: 'm1', title: 'Bộ xương (206 xương)', children: ['Xương đầu', 'Xương thân', 'Xương chi'] },
      { id: 'm2', title: 'Hệ cơ vân', children: ['Cơ co tạo lực kéo', 'Bám vào xương qua gân', 'Cử động đòn bẩy'] },
      { id: 'm3', title: 'Vệ sinh & Sơ cứu', children: ['Ngồi đúng tư thế', 'Tăng cường Calcium + Vitamin D', 'Cố định nẹp khi gãy xương'] },
    ],
    glossary: [
      { term: 'Khớp động', definition: 'Khớp có diện khớp tròn, sụn trơn và dịch khớp giúp cử động linh hoạt (khớp gối, khớp khuỷu).' },
      { term: 'Cong vẹo cột sống', definition: 'Tình trạng cột sống bị lệch sang bên hoặc gù quá mức do tư thế ngồi sai kéo dài.' },
    ],
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'khtn8-bai33',
    grade: 8,
    chapter: 'Chương VII: Sinh học cơ thể người',
    lessonNumber: 33,
    title: 'Bài 33: Máu và hệ tuần hoàn của cơ thể người',
    summary:
      'Máu và hệ tuần hoàn vận chuyển oxygen, chất dinh dưỡng đến tế bào và mang chất thải đi, đồng thời bảo vệ cơ thể chống lại mầm bệnh.',
    theorySections: [
      {
        heading: '1. Thành phần của máu và miễn dịch',
        points: [
          'Máu gồm huyết tương (55%) và các tế bào máu (45%: hồng cầu vận chuyển O2, bạch cầu bảo vệ cơ thể, tiểu cầu tham gia đông máu).',
          'Hệ nhóm máu ABO gồm 4 nhóm: A, B, AB, O. Truyền máu cần tuân thủ nguyên tắc tránh ngưng kết hồng cầu.',
          'Miễn dịch là khả năng cơ thể chống lại các tác nhân gây bệnh nhờ hàng rào bảo vệ tự nhiên và kháng thể đặc hiệu (vaccine giúp tạo miễn dịch chủ động).',
        ],
      },
      {
        heading: '2. Cấu tạo hệ tuần hoàn và hai vòng tuần hoàn',
        points: [
          'Hệ tuần hoàn gồm tim (4 ngăn: 2 tâm nhĩ, 2 tâm thất) và hệ mạch (động mạch, tĩnh mạch, mao mạch).',
          'Vòng tuần hoàn nhỏ đưa máu qua phổi để trao đổi khí; vòng tuần hoàn lớn đưa máu giàu O2 đi nuôi toàn bộ cơ thể.',
        ],
      },
    ],
    imageUrl: '/src/assets/images/grade8_human_biology_1797044336751.jpg',
    imageCaption: 'Cấu tạo tim 4 ngăn và cơ chế tuần hoàn máu - trao đổi khí ở phổi',
    mindMap: [
      { id: 'c1', title: 'Thành phần máu', children: ['Huyết tương (55%)', 'Hồng cầu (chứa Hb)', 'Bạch cầu (miễn dịch)', 'Tiểu cầu (đông máu)'] },
      { id: 'c2', title: 'Nhóm máu ABO', children: ['Nhóm O (chuyên cho)', 'Nhóm AB (chuyên nhận)', 'Nguyên tắc truyền máu an toàn'] },
      { id: 'c3', title: 'Hệ tuần hoàn', children: ['Tim 4 ngăn', 'Động mạch - Mao mạch - Tĩnh mạch', 'Vòng tuần hoàn nhỏ & lớn'] },
    ],
    glossary: [
      { term: 'Hemoglobin (Hb)', definition: 'Huyết sắc tố trong hồng cầu có khả năng kết hợp thuận nghịch với oxygen và carbon dioxide.' },
      { term: 'Kháng nguyên / Kháng thể', definition: 'Kháng nguyên là phân tử lạ kích thích đáp ứng miễn dịch; kháng thể là protein do bạch cầu tiết ra để vô hiệu hóa kháng nguyên.' },
    ],
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'khtn8-bai34',
    grade: 8,
    chapter: 'Chương VII: Sinh học cơ thể người',
    lessonNumber: 34,
    title: 'Bài 34: Hệ hô hấp ở người',
    summary:
      'Hệ hô hấp thực hiện quá trình trao đổi khí giữa cơ thể và môi trường, cung cấp O2 cho tế bào hô hấp và thải CO2 ra ngoài.',
    theorySections: [
      {
        heading: '1. Cấu tạo đường dẫn khí và phổi',
        points: [
          'Đường dẫn khí gồm: mũi → họng → thanh quản → khí quản → phế quản.',
          'Hai lá phổi chứa hàng trăm triệu phế nang có màng mỏng và mạng mao mạch dày đặc giúp trao đổi khí hiệu quả.',
        ],
      },
      {
        heading: '2. Cơ chế thông khí và bảo vệ hệ hô hấp',
        points: [
          'Hít vào: cơ liên sườn ngoài và cơ hoành co → thể tích lồng ngực tăng → áp suất phổi giảm → không khí tràn vào.',
          'Thở ra: các cơ giãn → thể tích lồng ngực giảm → khí CO2 bị đẩy ra ngoài.',
          'Tránh khói thuốc lá, bụi mịn PM2.5 và tập hít thở sâu để phòng bệnh viêm đường hô hấp.',
        ],
      },
    ],
    imageUrl: '/src/assets/images/grade8_human_biology_1797044336751.jpg',
    imageCaption: 'Phổi, phế quản và phế nang thực hiện trao đổi khí O2 - CO2',
    mindMap: [
      { id: 'h1', title: 'Cấu tạo', children: ['Đường dẫn khí (mũi đến phế quản)', 'Hai lá phổi & Phế nang'] },
      { id: 'h2', title: 'Thông khí ở phổi', children: ['Hít vào (cơ hoành co)', 'Thở ra (cơ hoành giãn)'] },
      { id: 'h3', title: 'Phòng bệnh hô hấp', children: ['Không hút thuốc lá', 'Đeo khẩu trang nơi bụi', 'Tiêm phòng cúm/lao'] },
    ],
    glossary: [
      { term: 'Phế nang', definition: 'Đơn vị cấu tạo tận cùng của phổi, nơi diễn ra sự khuếch tán khí O2 và CO2 với máu.' },
    ],
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'khtn8-bai44',
    grade: 8,
    chapter: 'Chương VIII: Sinh vật và môi trường',
    lessonNumber: 44,
    title: 'Bài 44: Hệ sinh thái',
    summary:
      'Hệ sinh thái là một hệ thống hoàn chỉnh gồm quần xã sinh vật và sinh cảnh, trong đó vật chất tuần hoàn và năng lượng chuyển hóa liên tục qua chuỗi và lưới thức ăn.',
    theorySections: [
      {
        heading: '1. Thành phần cấu trúc của hệ sinh thái',
        points: [
          'Thành phần vô sinh (sinh cảnh): ánh sáng, nhiệt độ, nước, đất, không khí.',
          'Thành phần hữu sinh (quần xã): Sinh vật sản xuất (thực vật, tảo), Sinh vật tiêu thụ (động vật ăn thực vật và ăn thịt), Sinh vật phân giải (vi khuẩn, nấm).',
        ],
      },
      {
        heading: '2. Chuỗi thức ăn và lưới thức ăn',
        points: [
          'Chuỗi thức ăn là một dãy gồm nhiều loài có quan hệ dinh dưỡng với nhau, mỗi loài là một mắt xích.',
          'Lưới thức ăn gồm nhiều chuỗi thức ăn có các mắt xích chung, giúp hệ sinh thái ổn định hơn trước biến động môi trường.',
        ],
      },
    ],
    imageUrl: '/src/assets/images/grade8_human_biology_1797044336751.jpg',
    imageCaption: 'Chuỗi và lưới thức ăn trong hệ sinh thái rừng tự nhiên',
    mindMap: [
      { id: 'e1', title: 'Thành phần hệ sinh thái', children: ['Vô sinh (Sinh cảnh)', 'Sinh vật sản xuất', 'Sinh vật tiêu thụ', 'Sinh vật phân giải'] },
      { id: 'e2', title: 'Trao đổi vật chất & năng lượng', children: ['Chuỗi thức ăn', 'Lưới thức ăn', 'Tháp sinh thái'] },
    ],
    glossary: [
      { term: 'Sinh vật sản xuất', definition: 'Sinh vật tự dưỡng có khả năng quang hợp tổng hợp chất hữu cơ từ chất vô cơ.' },
      { term: 'Lưới thức ăn', definition: 'Tập hợp các chuỗi thức ăn đan xen nhau thông qua các mắt xích chung trong quần xã.' },
    ],
    updatedAt: '2026-12-01T08:00:00.000Z',
  },

  // ================= LỚP 9 - PHẦN VẬT SỐNG (KẾT NỐI TRI THỨC) =================
  {
    id: 'khtn9-bai36',
    grade: 9,
    chapter: 'Chương XI: Di truyền học Mendel. Cơ sở phân tử',
    lessonNumber: 36,
    title: 'Bài 36: Khái quát về di truyền học',
    summary:
      'Di truyền học nghiên cứu cơ chế truyền đạt tính trạng từ thế hệ này sang thế hệ khác và sự xuất hiện biến dị ở sinh vật.',
    theorySections: [
      {
        heading: '1. Di truyền, biến dị và đối tượng nghiên cứu của Mendel',
        points: [
          'Di truyền là hiện tượng truyền đạt các tính trạng của bố mẹ, tổ tiên cho các thế hệ con cháu.',
          'Biến dị là hiện tượng con sinh ra có những đặc điểm khác với bố mẹ và khác nhau ở nhiều chi tiết.',
          'Gregor Mendel chọn đậu Hà Lan (Pisum sativum) làm đối tượng nghiên cứu vì tự thụ phấn nghiêm ngặt, thời gian thế hệ ngắn và có nhiều cặp tính trạng tương phản rõ rệt.',
        ],
      },
      {
        heading: '2. Một số thuật ngữ cơ bản',
        points: [
          'Tính trạng tương phản là hai trạng thái biểu hiện trái ngược nhau của cùng một loại tính trạng (ví dụ: hạt vàng và hạt xanh).',
          'Kiểu gene là tổ hợp toàn bộ các gene trong tế bào cơ thể; kiểu hình là tổ hợp toàn bộ các tính trạng biểu hiện ra bên ngoài.',
        ],
      },
    ],
    imageUrl: '/src/assets/images/grade9_genetics_dna_1797044337105.jpg',
    imageCaption: 'Thí nghiệm đậu Hà Lan của Mendel và các khái niệm cơ bản về kiểu gene, kiểu hình',
    mindMap: [
      { id: 'g1', title: 'Khái niệm cốt lõi', children: ['Di truyền', 'Biến dị', 'Gene & Allele'] },
      { id: 'g2', title: 'Phương pháp Mendel', children: ['Chọn đậu Hà Lan', 'Tạo dòng thuần chủng', 'Lai phân tích các cặp tính trạng tương phản'] },
    ],
    glossary: [
      { term: 'Allele (Alen)', definition: 'Các trạng thái khác nhau của cùng một gene nằm tại một locus xác định trên cặp NST tương đồng.' },
      { term: 'Dòng thuần chủng', definition: 'Cơ thể đồng hợp tử về cặp gene đang xét, khi tự thụ phấn không phân li tính trạng ở đời sau.' },
    ],
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'khtn9-bai37',
    grade: 9,
    chapter: 'Chương XI: Di truyền học Mendel. Cơ sở phân tử',
    lessonNumber: 37,
    title: 'Bài 37: Các quy luật di truyền của Mendel',
    summary:
      'Quy luật phân li và quy luật phân li độc lập giải thích tỉ lệ phân li kiểu hình 3:1 (lai 1 cặp tính trạng) và 9:3:3:1 (lai 2 cặp tính trạng) ở F2.',
    theorySections: [
      {
        heading: '1. Quy luật phân li (Lai một cặp tính trạng)',
        points: [
          'P thuần chủng (AA x aa) → F1 đồng tính trội (100% Aa) → F2 phân li kiểu hình 3 trội : 1 lặn (tỉ lệ kiểu gene 1 AA : 2 Aa : 1 aa).',
          'Nội dung: Mỗi tính trạng do một cặp allele quy định; khi giảm phân tạo giao tử, mỗi giao tử chỉ nhận một allele từ cặp đó.',
          'Phép lai phân tích (cá thể trội x cá thể lặn đồng hợp aa) giúp xác định kiểu gene của cá thể mang tính trạng trội.',
        ],
      },
      {
        heading: '2. Quy luật phân li độc lập (Lai hai cặp tính trạng)',
        points: [
          'Khi các cặp allele nằm trên các cặp nhiễm sắc thể tương đồng khác nhau, chúng phân li độc lập trong quá trình phát sinh giao tử.',
          'Tỉ lệ kiểu hình ở F2 là tích xác suất của từng cặp tính trạng: (3:1) × (3:1) = 9 : 3 : 3 : 1, làm xuất hiện các biến dị tổ hợp.',
        ],
      },
    ],
    imageUrl: '/src/assets/images/grade9_genetics_dna_1797044337105.jpg',
    imageCaption: 'Sơ đồ lai một cặp và hai cặp tính trạng trên đậu Hà Lan (KHTN 9)',
    mindMap: [
      { id: 'm37-1', title: 'Quy luật phân li', children: ['F1: 100% Aa', 'F2 kiểu hình: 3 trội : 1 lặn', 'Lai phân tích: kiểm tra đồng hợp/dị hợp'] },
      { id: 'm37-2', title: 'Phân li độc lập', children: ['Điều kiện: nằm trên các NST khác nhau', 'F2: 9 : 3 : 3 : 1', 'Tạo biến dị tổ hợp'] },
    ],
    glossary: [
      { term: 'Lai phân tích', definition: 'Phép lai giữa cá thể mang tính trạng trội cần xác định kiểu gene với cá thể mang tính trạng lặn tương ứng.' },
      { term: 'Biến dị tổ hợp', definition: 'Sự tổ hợp lại các allele vốn có của bố mẹ tạo ra kiểu hình khác bố mẹ ở đời con.' },
    ],
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'khtn9-bai38',
    grade: 9,
    chapter: 'Chương XI: Di truyền học Mendel. Cơ sở phân tử',
    lessonNumber: 38,
    title: 'Bài 38: Nucleic acid và gene',
    summary:
      'DNA và RNA là các đại phân tử sinh học cấu tạo theo nguyên tắc đa phân từ đơn phân nucleotide, lưu giữ và truyền đạt thông tin di truyền.',
    theorySections: [
      {
        heading: '1. Cấu trúc hóa học và không gian của DNA',
        points: [
          'DNA cấu tạo từ 4 loại nucleotide: A (Adenine), T (Thymine), G (Guanine), C (Cytosine).',
          'Mô hình xoắn kép gồm 2 mạch polynucleotide song song ngược chiều, liên kết theo nguyên tắc bổ sung: A liên kết với T bằng 2 liên kết hydrogen; G liên kết với C bằng 3 liên kết hydrogen.',
          'Hệ quả: A = T, G = C và (A + G) / (T + C) = 1.',
        ],
      },
      {
        heading: '2. Phân biệt DNA và các loại RNA',
        points: [
          'RNA cấu tạo gồm 1 mạch đơn từ 4 loại nucleotide: A, U (Uracil), G, C.',
          'Có 3 loại RNA chính: mRNA (truyền thông tin tổng hợp protein), tRNA (vận chuyển amino acid), rRNA (cấu tạo ribosome).',
          'Gene là một đoạn của phân tử DNA mang thông tin mã hóa cho một chuỗi polypeptide hoặc một phân tử RNA.',
        ],
      },
    ],
    imageUrl: '/src/assets/images/grade9_genetics_dna_1797044337105.jpg',
    imageCaption: 'Cấu trúc xoắn kép DNA với nguyên tắc bổ sung A-T và G-C',
    mindMap: [
      { id: 'd1', title: 'Phân tử DNA', children: ['2 mạch xoắn kép', 'Đơn phân: A, T, G, C', 'NTBS: A=T (2 LK H), G≡C (3 LK H)'] },
      { id: 'd2', title: 'Phân tử RNA', children: ['1 mạch đơn', 'Đơn phân: A, U, G, C', 'mRNA, tRNA, rRNA'] },
    ],
    glossary: [
      { term: 'Nguyên tắc bổ sung', definition: 'Sự bắt cặp đặc hiệu giữa các base nitrogenous đối diện trên hai mạch: A với T (hoặc U), G với C.' },
      { term: 'Gene', definition: 'Đoạn trình tự nucleotide trên DNA quy định một sản phẩm là chuỗi polypeptide hoặc phân tử RNA.' },
    ],
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'khtn9-bai43',
    grade: 9,
    chapter: 'Chương XII: Di truyền nhiễm sắc thể',
    lessonNumber: 43,
    title: 'Bài 43: Nguyên phân và giảm phân',
    summary:
      'Nguyên phân duy trì ổn định bộ NST 2n ở tế bào sinh dưỡng, còn giảm phân tạo giao tử đơn bội n kết hợp thụ tinh khôi phục bộ 2n qua các thế hệ.',
    theorySections: [
      {
        heading: '1. Nguyên phân (Phân bào nguyên nhiễm)',
        points: [
          'Xảy ra ở tế bào sinh dưỡng và tế bào sinh dục sơ khai.',
          'Từ 1 tế bào mẹ (2n) qua 1 lần phân bào tạo ra 2 tế bào con có bộ NST giống hệt nhau và giống tế bào mẹ (2n).',
          'Ý nghĩa: giúp cơ thể lớn lên, tái sinh mô tổn thương và duy trì ổn định bộ NST đặc trưng của loài.',
        ],
      },
      {
        heading: '2. Giảm phân (Phân bào giảm nhiễm)',
        points: [
          'Xảy ra ở tế bào sinh dục chín, gồm 2 lần phân bào liên tiếp (Giảm phân I và Giảm phân II) nhưng NST chỉ nhân đôi 1 lần.',
          'Từ 1 tế bào mẹ (2n) tạo ra 4 tế bào con đơn bội (n). Có hiện tượng trao đổi chéo ở kì đầu I tạo sự đa dạng giao tử.',
        ],
      },
    ],
    imageUrl: '/src/assets/images/grade9_genetics_dna_1797044337105.jpg',
    imageCaption: 'Nhiễm sắc thể và cơ chế phân li NST trong nguyên phân - giảm phân',
    mindMap: [
      { id: 'ng1', title: 'Nguyên phân', children: ['1 tế bào (2n) → 2 tế bào (2n)', 'Tế bào sinh dưỡng', 'Giúp cơ thể sinh trưởng'] },
      { id: 'ng2', title: 'Giảm phân', children: ['1 tế bào (2n) → 4 giao tử (n)', 'Tế bào sinh dục chín', 'Tạo biến dị tổ hợp'] },
    ],
    glossary: [
      { term: 'Bộ NST lưỡng bội (2n)', definition: 'Bộ nhiễm sắc thể chứa các cặp nhiễm sắc thể tương đồng, có nguồn gốc từ bố và mẹ.' },
      { term: 'Bộ NST đơn bội (n)', definition: 'Bộ nhiễm sắc thể trong giao tử, chỉ chứa một chiếc của mỗi cặp tương đồng.' },
    ],
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'khtn9-bai49',
    grade: 9,
    chapter: 'Chương XIV: Tiến hóa',
    lessonNumber: 49,
    title: 'Bài 49: Khái niệm tiến hóa và các hình thức chọn lọc',
    summary:
      'Tiến hóa giải thích sự biến đổi của các loài qua thời gian dưới tác động của chọn lọc tự nhiên và chọn lọc nhân tạo.',
    theorySections: [
      {
        heading: '1. Tiến hóa và chọn lọc nhân tạo',
        points: [
          'Tiến hóa là quá trình thay đổi cấu trúc di truyền của quần thể sinh vật qua nhiều thế hệ dẫn đến thích nghi và hình thành loài mới.',
          'Chọn lọc nhân tạo do con người tiến hành nhằm giữ lại những biến dị phù hợp với nhu cầu kinh tế, thẩm mĩ của con người (ví dụ: nhiều giống gà, hoa, cây trồng từ một loài hoang dại).',
        ],
      },
      {
        heading: '2. Chọn lọc tự nhiên theo Darwin',
        points: [
          'Chọn lọc tự nhiên giữ lại các cá thể mang biến dị có lợi giúp thích nghi tốt với môi trường và đào thải các biến dị bất lợi.',
          'Kết quả của chọn lọc tự nhiên là sự hình thành các đặc điểm thích nghi và đa dạng sinh giới.',
        ],
      },
    ],
    imageUrl: '/src/assets/images/grade9_genetics_dna_1797044337105.jpg',
    imageCaption: 'Tiến hóa thích nghi qua chọn lọc tự nhiên (ví dụ chim sẻ Darwin)',
    mindMap: [
      { id: 'ev1', title: 'Chọn lọc nhân tạo', children: ['Động lực: nhu cầu con người', 'Kết quả: giống vật nuôi, cây trồng đa dạng'] },
      { id: 'ev2', title: 'Chọn lọc tự nhiên', children: ['Động lực: đấu tranh sinh tồn', 'Giữ biến dị có lợi', 'Hình thành đặc điểm thích nghi & loài mới'] },
    ],
    glossary: [
      { term: 'Chọn lọc tự nhiên', definition: 'Quá trình phân hóa khả năng sống sót và sinh sản của các cá thể có kiểu gene khác nhau trong quần thể.' },
    ],
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
];

export const INITIAL_QUESTIONS: Question[] = [
  // LỚP 8
  {
    id: 'q8-1',
    grade: 8,
    lessonId: 'khtn8-bai30',
    type: 'mcq',
    prompt: 'Thứ tự các cấp độ tổ chức trong cơ thể người từ thấp đến cao là gì?',
    options: [
      'Tế bào → Mô → Cơ quan → Hệ cơ quan → Cơ thể',
      'Mô → Tế bào → Cơ quan → Hệ cơ quan → Cơ thể',
      'Tế bào → Cơ quan → Mô → Hệ cơ quan → Cơ thể',
      'Cơ quan → Mô → Tế bào → Hệ cơ quan → Cơ thể',
    ],
    correctAnswer: '0',
    explanation: 'Trong cơ thể đa bào như người, tế bào là đơn vị cơ bản tạo nên mô, nhiều mô hợp thành cơ quan, các cơ quan phối hợp tạo hệ cơ quan và toàn bộ cơ thể.',
    difficulty: 'Nhận biết',
  },
  {
    id: 'q8-2',
    grade: 8,
    lessonId: 'khtn8-bai31',
    type: 'true_false',
    prompt: 'Nhận định sau đúng hay sai: Thành phần chất hữu cơ giúp xương có tính cứng chắc, còn chất khoáng giúp xương dẻo dai.',
    correctAnswer: 'Sai',
    explanation: 'Sai. Ngược lại mới đúng: chất hữu cơ (cốt giao) tạo tính dẻo dai đàn hồi cho xương, còn chất khoáng (chủ yếu calcium) tạo độ cứng chắc.',
    difficulty: 'Thông hiểu',
  },
  {
    id: 'q8-3',
    grade: 8,
    lessonId: 'khtn8-bai33',
    type: 'mcq',
    prompt: 'Thành phần nào của máu đóng vai trò chính trong quá trình đông máu khi bị thương?',
    options: ['Hồng cầu', 'Bạch cầu', 'Tiểu cầu', 'Huyết tương'],
    correctAnswer: '2',
    explanation: 'Tiểu cầu giải phóng enzyme giúp biến đổi fibrinogen hòa tan trong huyết tương thành mạng lưới fibrin giữ các tế bào máu tạo cục máu đông.',
    difficulty: 'Nhận biết',
  },
  {
    id: 'q8-4',
    grade: 8,
    lessonId: 'khtn8-bai33',
    type: 'short_answer',
    prompt: 'Trong hệ nhóm máu ABO, nhóm máu nào có thể truyền được cho tất cả các nhóm máu khác trong trường hợp khẩn cấp (lượng nhỏ)?',
    correctAnswer: 'O',
    explanation: 'Hồng cầu nhóm máu O không mang kháng nguyên A và B trên bề mặt nên không bị kháng thể trong huyết tương người nhận gây ngưng kết.',
    difficulty: 'Thông hiểu',
  },
  {
    id: 'q8-5',
    grade: 8,
    lessonId: 'khtn8-bai34',
    type: 'mcq',
    prompt: 'Sự trao đổi khí O2 và CO2 giữa không khí và máu diễn ra trực tiếp tại bộ phận nào của phổi?',
    options: ['Khí quản', 'Thanh quản', 'Phế nang', 'Khoang mũi'],
    correctAnswer: '2',
    explanation: 'Phế nang có vách rất mỏng và mạng lưới mao mạch bao quanh dày đặc giúp O2 và CO2 khuếch tán nhanh chóng.',
    difficulty: 'Nhận biết',
  },
  {
    id: 'q8-6',
    grade: 8,
    lessonId: 'khtn8-bai44',
    type: 'essay',
    prompt: 'Cho các sinh vật: Cỏ, Châu chấu, Ếch, Rắn, Vi sinh vật phân giải. Hãy viết một chuỗi thức ăn hoàn chỉnh và giải thích vai trò của sinh vật phân giải trong hệ sinh thái.',
    correctAnswer: 'Cỏ → Châu chấu → Ếch → Rắn → Vi sinh vật phân giải. Sinh vật phân giải phân hủy xác sinh vật và chất thải thành chất vô cơ trả lại cho đất và môi trường để thực vật tái sử dụng.',
    explanation: 'Mỗi chuỗi thức ăn bắt đầu từ sinh vật sản xuất (cỏ), qua các bậc sinh vật tiêu thụ và khép kín vòng tuần hoàn vật chất nhờ sinh vật phân giải.',
    difficulty: 'Vận dụng',
  },
  // LỚP 9
  {
    id: 'q9-1',
    grade: 9,
    lessonId: 'khtn9-bai36',
    type: 'mcq',
    prompt: 'Đối tượng thực vật chính mà Gregor Mendel đã sử dụng để phát hiện ra các quy luật di truyền là loài nào?',
    options: ['Cây lúa nước', 'Đậu Hà Lan', 'Cây ngô', 'Hoa dạ yên thảo'],
    correctAnswer: '1',
    explanation: 'Mendel chọn đậu Hà Lan (Pisum sativum) vì có khả năng tự thụ phấn nghiêm ngặt, dễ kiểm soát phép lai và có các cặp tính trạng tương phản rõ ràng.',
    difficulty: 'Nhận biết',
  },
  {
    id: 'q9-2',
    grade: 9,
    lessonId: 'khtn9-bai37',
    type: 'mcq',
    prompt: 'Ở đậu Hà Lan, hạt vàng (A) trội hoàn toàn so với hạt xanh (a). Khi lai hai cây F1 dị hợp Aa × Aa, tỉ lệ kiểu hình ở F2 là bao nhiêu?',
    options: [
      '1 hạt vàng : 1 hạt xanh',
      '3 hạt vàng : 1 hạt xanh',
      '100% hạt vàng',
      '9 hạt vàng : 7 hạt xanh',
    ],
    correctAnswer: '1',
    explanation: 'Theo quy luật phân li: Aa × Aa cho tỉ lệ kiểu gene 1 AA : 2 Aa : 1 aa, tương ứng kiểu hình 3 hạt vàng (AA, Aa) : 1 hạt xanh (aa).',
    difficulty: 'Thông hiểu',
  },
  {
    id: 'q9-3',
    grade: 9,
    lessonId: 'khtn9-bai38',
    type: 'short_answer',
    prompt: 'Một đoạn phân tử DNA có 300 nucleotide loại Adenine (A) và 450 nucleotide loại Guanine (G). Hãy cho biết số nucleotide loại Thymine (T) của đoạn DNA đó.',
    correctAnswer: '300',
    explanation: 'Theo nguyên tắc bổ sung trên phân tử DNA mạch kép, số nucleotide loại A luôn bằng số nucleotide loại T (A = T = 300).',
    difficulty: 'Vận dụng',
  },
  {
    id: 'q9-4',
    grade: 9,
    lessonId: 'khtn9-bai38',
    type: 'true_false',
    prompt: 'Nhận định sau đúng hay sai: Phân tử RNA có cấu trúc mạch đơn và chứa đơn phân Uracil (U) thay cho Thymine (T).',
    correctAnswer: 'Đúng',
    explanation: 'Đúng. RNA cấu tạo một mạch polynucleotide gồm 4 loại đơn phân A, U, G, C; không có T như DNA.',
    difficulty: 'Nhận biết',
  },
  {
    id: 'q9-5',
    grade: 9,
    lessonId: 'khtn9-bai43',
    type: 'mcq',
    prompt: 'Kết thúc quá trình giảm phân bình thường từ 1 tế bào mẹ có bộ nhiễm sắc thể lưỡng bội 2n sẽ tạo ra bao nhiêu tế bào con?',
    options: [
      '2 tế bào con có bộ NST 2n',
      '2 tế bào con có bộ NST n',
      '4 tế bào con có bộ NST n',
      '4 tế bào con có bộ NST 2n',
    ],
    correctAnswer: '2',
    explanation: 'Giảm phân gồm 1 lần nhân đôi NST và 2 lần phân bào liên tiếp nên từ 1 tế bào mẹ 2n tạo ra 4 tế bào con có bộ NST giảm đi một nửa (n).',
    difficulty: 'Nhận biết',
  },
  {
    id: 'q9-6',
    grade: 9,
    lessonId: 'khtn9-bai49',
    type: 'essay',
    prompt: 'Hãy phân biệt chọn lọc tự nhiên và chọn lọc nhân tạo về động lực chọn lọc và kết quả tạo ra.',
    correctAnswer: 'Chọn lọc nhân tạo có động lực là nhu cầu, thị hiếu của con người, tạo ra các giống vật nuôi và cây trồng đa dạng. Chọn lọc tự nhiên có động lực là đấu tranh sinh tồn trong tự nhiên, giữ lại đặc điểm thích nghi và hình thành loài mới.',
    explanation: 'So sánh rõ hai tiêu chí: chủ thể/động lực tác động và kết quả đối với sinh vật.',
    difficulty: 'Thông hiểu',
  },
];

export const INITIAL_EXAMS: Exam[] = [
  {
    id: 'exam-8-gk2',
    title: 'Kiểm tra 15 phút – KHTN 8 (Sinh học cơ thể người & Hệ sinh thái)',
    grade: 8,
    classLabel: 'Khối 8 (Toàn khối)',
    durationMinutes: 15,
    questionIds: ['q8-1', 'q8-2', 'q8-3', 'q8-4', 'q8-5', 'q8-6'],
    isPublished: true,
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'exam-9-gk2',
    title: 'Kiểm tra 15 phút – KHTN 9 (Di truyền học & Tiến hóa)',
    grade: 9,
    classLabel: 'Khối 9 (Toàn khối)',
    durationMinutes: 15,
    questionIds: ['q9-1', 'q9-2', 'q9-3', 'q9-4', 'q9-5', 'q9-6'],
    isPublished: true,
    createdAt: '2026-12-01T08:00:00.000Z',
  },
];

export const INITIAL_MATERIALS: StudyMaterial[] = [
  {
    id: 'mat-8-1',
    grade: 8,
    lessonId: 'khtn8-bai33',
    title: 'Sơ đồ tóm tắt Hệ tuần hoàn & Miễn dịch – KHTN 8',
    description: 'Tài liệu ôn tập trọng tâm công thức tính nhịp tim, thành phần máu và nguyên tắc truyền máu ABO.',
    type: 'Tóm tắt kiến thức',
    content:
      '• Huyết tương (55%): nước, protein, chất dinh dưỡng.\n• Hồng cầu: chứa Hemoglobin (Hb) vận chuyển O2.\n• Bạch cầu: thực bào, sản sinh kháng thể bảo vệ cơ thể.\n• Tiểu cầu: giải phóng enzyme làm đông máu.\n• Sơ đồ truyền máu an toàn: O → A, B, AB, O; AB nhận được từ tất cả các nhóm.',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'mat-9-1',
    grade: 9,
    lessonId: 'khtn9-bai38',
    title: 'Công thức giải nhanh bài tập DNA & RNA – KHTN 9',
    description: 'Tổng hợp các công thức tính chiều dài, số chu kì xoắn, khối lượng và số lượng nucleotide theo nguyên tắc bổ sung.',
    type: 'Đề cương ôn tập',
    content:
      '• Tổng số nucleotide của DNA: N = 2A + 2G = A + T + G + C.\n• Chiều dài DNA (Å): L = (N / 2) × 3,4 Å.\n• Số liên kết hydrogen: H = 2A + 3G.\n• Nguyên tắc bổ sung trong phiên mã tạo mRNA: A(gốc) → U; T(gốc) → A; G(gốc) → C; C(gốc) → G.',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
];
