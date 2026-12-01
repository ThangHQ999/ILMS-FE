import { fromGraph, type StoredGraph } from './graph-adapter';
import type { ReviewDraft } from './review-state';

/** Sample content, in the shape the backend stores a draft, with the usual faults of a machine draft. */
export const MOCK_GRAPH: StoredGraph = {
  schema_version: 'local-graph-draft-2',
  status: 'DRAFT',
  topics: [
    { id: 't1', name: 'Bài 1. Cách tiếp cận', summary: 'Hai cách tổ chức chương trình.', chunk_ids: ['c1', 'c2'], concepts_included: ['Lập trình thủ tục', 'Lập trình hướng đối tượng'] },
    { id: 't2', name: 'Bài 2. Khái niệm cơ bản', summary: 'Lớp, đối tượng và các tính chất.', chunk_ids: ['c3', 'c4'], concepts_included: ['Lớp', 'Đóng gói', 'Đóng gói dữ liệu', 'Kế thừa', 'Đa hình', 'Giao diện'] },
  ],
  entities: [
    {
      id: 'procedural', name: 'Lập trình thủ tục', description: 'Chia chương trình thành các hàm.', source_claim_ids: ['k1'],
      definition: { id: 'procedural-def', content: 'Chương trình được chia thành các hàm, mỗi hàm thực hiện một công việc.', conditions: [], exceptions: [], source_claim_ids: ['k1'] },
      examples: [{ id: 'procedural-ex', title: 'Chương trình ngân hàng', explanation: 'Biến số dư toàn cục; một hàm thu phí quên kiểm tra làm số dư âm.', code_snippet: '', source_claim_ids: ['k2'] }],
      arguments: [], processes: [], exercises: [
        { id: 'procedural-exercise', title: 'Quản lý sách', content: 'Viết chương trình thủ tục quản lý ba cuốn sách, rồi thêm yêu cầu ghi người đang mượn.', difficulty: 'EASY', process_id: null, exercise_steps: [], source_claim_ids: ['k3'] },
      ],
    },
    {
      id: 'oop', name: 'Lập trình hướng đối tượng', description: 'Gom dữ liệu và hành vi thành đối tượng.', source_claim_ids: ['k4'],
      definition: { id: 'oop-def', content: 'Gom dữ liệu và các hàm thao tác trên dữ liệu đó thành đối tượng.', conditions: [], exceptions: [], source_claim_ids: ['k4'] },
      examples: [{ id: 'oop-ex', title: 'Điều khiển ti vi', explanation: 'Bấm nút mà không cần biết mạch điện bên trong.', code_snippet: '', source_claim_ids: ['k5'] }],
      arguments: [{ id: 'oop-arg', hypothesis: 'Phần mềm lớn khó bảo trì khi dữ liệu dùng chung.', evidence: 'Khi cấu trúc dữ liệu đổi, gần như mọi hàm liên quan phải sửa.', conclusion: 'Cần gói dữ liệu cùng hành vi.', source_claim_ids: ['k6'] }],
      processes: [], exercises: [],
    },
    {
      id: 'class', name: 'Lớp', description: 'Bản thiết kế của đối tượng.', source_claim_ids: ['k7'],
      definition: { id: 'class-def', content: 'Bản thiết kế định nghĩa thuộc tính và phương thức chung của một nhóm thực thể.', conditions: [], exceptions: [], source_claim_ids: ['k7'] },
      examples: [],
      arguments: [],
      processes: [{
        id: 'class-proc', name: 'Khai báo và dùng một lớp', description: 'Từ bản thiết kế đến đối tượng chạy được.', source_claim_ids: ['k8'],
        steps: [
          { id: 'class-s1', step_number: 1, action: 'Khai báo lớp với thuộc tính và phương thức.', hint_prompt: '' },
          { id: 'class-s2', step_number: 2, action: 'Viết hàm khởi tạo.', hint_prompt: 'Hàm khởi tạo trùng tên lớp.' },
          { id: 'class-s3', step_number: 3, action: 'Tạo đối tượng bằng new.', hint_prompt: '' },
        ],
      }],
      exercises: [{
        id: 'class-exercise', title: 'Lớp Book', content: 'Viết lớp Book có tên sách, tác giả, trạng thái đã mượn; thêm phương thức mượn và trả.', difficulty: 'MEDIUM',
        process_id: 'class-proc', source_claim_ids: ['k9'],
        exercise_steps: [
          { id: 'class-e1', step_number: 1, action: 'Khai báo ba thuộc tính.', expected_outcome: 'Lớp có ba trường.', socratic_question: 'Thuộc tính nào nên private?', common_mistake: 'Để mọi thuộc tính public.', process_step_id: 'class-s1' },
          { id: 'class-e2', step_number: 2, action: 'Viết phương thức mượn.', expected_outcome: 'Không mượn được sách đã mượn.', socratic_question: '', common_mistake: '' },
        ],
      }],
    },
    {
      id: 'encapsulation', name: 'Đóng gói', description: 'Bọc dữ liệu và phương thức vào một lớp.', source_claim_ids: ['k10'],
      definition: { id: 'enc-def', content: 'Bọc dữ liệu và phương thức thao tác trên dữ liệu vào cùng một lớp.', conditions: ['Thuộc tính khai báo private.'], exceptions: [], source_claim_ids: ['k10'] },
      examples: [{ id: 'enc-ex', title: 'Setter có kiểm tra', explanation: 'Setter kiểm tra điểm trung bình phải từ 0 đến 4.', code_snippet: 'void setGpa(double v) { if (v < 0 || v > 4) throw new IllegalArgumentException(); gpa = v; }', source_claim_ids: ['k11'] }],
      arguments: [], processes: [], exercises: [],
    },
    {
      id: 'data-hiding', name: 'Đóng gói dữ liệu', description: '', source_claim_ids: ['k12'],
      definition: { id: 'dh-def', content: 'Không cho bên ngoài truy cập trực tiếp chi tiết bên trong.', conditions: [], exceptions: [], source_claim_ids: ['k12'] },
      examples: [], arguments: [], processes: [], exercises: [],
    },
    {
      id: 'inheritance', name: 'Kế thừa', description: 'Lớp con dùng lại lớp cha.', source_claim_ids: ['k13'],
      definition: { id: 'inh-def', content: 'Lớp con tái sử dụng thuộc tính và phương thức của lớp cha.', conditions: [], exceptions: ['Java chỉ cho kế thừa một lớp cha.'], source_claim_ids: ['k13'] },
      examples: [{ id: 'inh-ex', title: '', explanation: 'Dog là một Mammal.', code_snippet: '', source_claim_ids: ['k14'] }],
      arguments: [], processes: [], exercises: [],
    },
    {
      id: 'polymorphism', name: 'Đa hình', description: 'Cùng thông điệp, phản ứng khác nhau.', source_claim_ids: ['k15'],
      definition: { id: 'poly-def', content: 'Các đối tượng thuộc lớp khác nhau phản ứng khác nhau với cùng một thông điệp.', conditions: [], exceptions: [], source_claim_ids: ['k15'] },
      examples: [], arguments: [], processes: [],
      exercises: [{ id: 'poly-exercise', title: 'Payable', content: 'Thiết kế giao diện Payable cho nhân viên và hóa đơn.', difficulty: 'HARD', process_id: null, exercise_steps: [], source_claim_ids: ['k16'] }],
    },
    {
      id: 'interface', name: 'Giao diện', description: '', source_claim_ids: ['k17'],
      examples: [{ id: 'if-ex', title: 'Điều khiển ti vi', explanation: 'Người dùng chỉ cần biết các nút.', code_snippet: '', source_claim_ids: ['k17'] }],
      arguments: [], processes: [], exercises: [],
    },
  ],
  knowledge_relations: [
    { id: 'r1', source_id: 'class', target_id: 'oop', kind: 'PART_OF', description: 'Lớp và đối tượng là nền tảng của lập trình hướng đối tượng.' },
    { id: 'r2', source_id: 'oop', target_id: 'procedural', kind: 'CONTRASTS_WITH', description: 'So với lập trình thủ tục, dữ liệu và hành vi đi cùng nhau.' },
    // Deliberately the wrong way round: inheritance is what polymorphism needs.
    { id: 'r3', source_id: 'inheritance', target_id: 'polymorphism', kind: 'REQUIRES', description: 'Kế thừa là điều kiện để ghi đè phương thức; ghi đè là cơ sở của đa hình.' },
    { id: 'r4', source_id: 'inheritance', target_id: 'class', kind: 'REQUIRES', description: 'Lớp và đối tượng là nền tảng để hiểu đóng gói và kế thừa.' },
  ],
};

export const MOCK_SOURCES: Record<string, string> = {
  k1: 'Lập trình thủ tục chia chương trình thành các hàm hay thủ tục, mỗi hàm thực hiện một công việc.',
  k2: 'Hàm withdraw đã kiểm tra số dư, nhưng hàm chargeFee thì không.',
  k3: 'Viết chương trình thủ tục quản lý ba cuốn sách của thư viện.',
  k4: 'Lập trình hướng đối tượng gom dữ liệu và các hàm thao tác trực tiếp trên dữ liệu đó thành một đơn vị gọi là đối tượng.',
  k5: 'Hãy nghĩ đến một chiếc điều khiển ti vi: bạn bấm nút tăng âm lượng mà không cần biết mạch điện bên trong.',
  k6: 'Khi cấu trúc dữ liệu thay đổi, gần như tất cả các hàm liên quan đến cấu trúc đó đều phải sửa đổi theo.',
  k7: 'Lớp là bản thiết kế hay khuôn mẫu định nghĩa các đặc điểm chung của một nhóm thực thể.',
  k8: 'Hàm khởi tạo chạy khi gọi new và đặt trạng thái ban đầu hợp lệ cho đối tượng.',
  k9: 'Viết lớp Book có tên sách, tác giả, trạng thái đã mượn.',
  k10: 'Đóng gói là bọc dữ liệu và các phương thức thao tác trên dữ liệu vào cùng một đơn vị là lớp.',
  k11: 'Giá trị của setter nằm ở chỗ nó có thể kiểm tra hợp lệ trước khi ghi.',
  k12: 'Che giấu thông tin là không cho bên ngoài truy cập trực tiếp chi tiết bên trong.',
  k13: 'Kế thừa cho phép một lớp mới tái sử dụng thuộc tính và phương thức của một lớp đã có.',
  k14: 'Kế thừa thể hiện quan hệ "is-a": Dog là một Mammal.',
  k15: 'Đa hình cho phép các đối tượng thuộc những lớp khác nhau phản ứng khác nhau với cùng một thông điệp.',
  k16: 'Thiết kế giao diện Payable có phương thức tính số tiền phải trả.',
  k17: 'Giao diện là phần bên ngoài nhìn thấy: đối tượng làm được những gì.',
};

export const mockDraft = (): ReviewDraft => fromGraph(MOCK_GRAPH, MOCK_SOURCES);
