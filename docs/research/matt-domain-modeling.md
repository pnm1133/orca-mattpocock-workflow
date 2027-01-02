# Domain modeling theo Matt Pocock

File này viết tiếng Việt vì dành cho owner đọc và theo dõi. Agent cần luật gốc thì đọc skill `domain-modeling`. Phần nói về một dự án cụ thể đã được bỏ ra. File này chỉ giữ phần dùng chung được cho mọi repo.

- **Ngày lấy nguồn:** 2026-12-25, repo `mattpocock/skills`, commit `688f28b1`.
- **Bản harness đang ghim (2026-12-26):** commit `3e16bfae`, cũ hơn bản trong file này. Luật gắn thêm tên cho từ chung chung (PR #1642) chưa có trong bản đó.
- **Thứ tự mục:** theo phần 02 "Domain Language" của khóa Software Factories for Real Engineers.
- **Giới hạn:** chưa ai xem video của khóa học. Nội dung lấy từ skill, trang docs và pull request công khai của Matt. Bài "Q&A" không có nguồn công khai nên không có ở đây.

## 1. Domain Language

Domain language là bộ từ chung của dự án. Owner, đồng nghiệp và agent gọi cùng một thứ bằng cùng một tên.

Khi thiết kế, skill `domain-modeling` làm 5 việc:

1. Báo ngay khi một từ vừa dùng trái với glossary.
2. Hỏi lại khi một từ mơ hồ. Ví dụ: "account" là Customer hay User?
3. Đưa ra tình huống cụ thể để thử ranh giới giữa hai khái niệm.
4. So lời nói với code, và chỉ ra chỗ không khớp.
5. Ghi từ vào `GLOSSARY.md` ngay lúc chốt, không gom lại cuối buổi.

Bản mới nhất có thêm một luật. Nếu một từ chung chung có hai nghĩa trong cùng một context, phải gắn thêm tên của thứ sở hữu nó. Ví dụ: viết "Message Action", không viết "Action".

Domain language có ích nhất khi đặt tên module, bảng dữ liệu, status và tiêu đề issue. Trong câu văn thường thì nó ít quan trọng hơn.

## 2. Using Grill with Docs

`/grill-with-docs` phỏng vấn mình về một kế hoạch, rồi ghi kết quả vào repo. Nó chạy hai skill: `grilling` để hỏi và `domain-modeling` để ghi.

| Thứ vừa chốt | Được ghi ở đâu |
| --- | --- |
| Một thuật ngữ | `GLOSSARY.md`, ghi ngay |
| Một quyết định đủ 3 điều kiện ở mục 4 | `docs/adr/` |
| Mọi quyết định khác | Chỉ nằm trong cuộc chat |

- **Dễ mất quyết định:** dòng thứ ba không được lưu ra file. Chạy `/to-spec` trong cùng cuộc chat, trước khi `/clear`.
- **Lỗi hay gặp:** agent chỉ load `grilling` mà quên `domain-modeling`. Nếu `GLOSSARY.md` không đổi sau buổi hỏi, hãy hỏi agent đã load skill nào.
- **Không có ADR mới là bình thường:** đa số buổi hỏi không tạo ra ADR nào.

## 3. ADRs

ADR ghi một quyết định và lý do chọn nó. Code cho biết app làm cái gì. ADR chỉ ghi thêm vì sao.

| | `GLOSSARY.md` | ADR |
| --- | --- | --- |
| Chứa gì | Một thứ là gì, trong 1-2 câu | Một quyết định, trong 1-3 câu |
| Khi nào ghi | Khi một từ mơ hồ đã được chốt | Khi đủ cả 3 điều kiện |
| Không được chứa | Chi tiết code, spec, ghi chú nháp | Nhật ký mọi lựa chọn trong ngày |

## 4. Writing an ADR

Chỉ viết ADR khi đủ cả 3 điều kiện:

1. **Khó đảo ngược:** đổi ý sau này sẽ tốn công đáng kể.
2. **Gây thắc mắc:** người đọc code sẽ hỏi "sao lại làm kiểu này?".
3. **Có đánh đổi thật:** đã có cách khác, và mình chọn một cách vì lý do cụ thể.

Mẫu ADR chỉ cần một tiêu đề và 1-3 câu: bối cảnh, quyết định, lý do. Có hai mục tùy chọn:

- **Considered Options:** dùng khi nên nhớ cách đã bị loại.
- **Consequences:** dùng khi có ảnh hưởng mà người đọc khó đoán ra.

Mẫu mới không còn Status, vì đó là dòng hay bị cũ nhất.

## 5. Pruning the Glossary

Glossary dài là dấu hiệu nó đang chứa thứ không phải thuật ngữ. Trang docs của Matt khuyên chạy lệnh này:

```text
/grill-with-docs make my GLOSSARY.md more concise and remove any implementation details from it
```

Cách xét từng mục:

1. Bỏ chi tiết code và quyết định thiết kế.
2. Bỏ thuật ngữ lập trình chung, như timeout hoặc các loại lỗi.
3. Rút định nghĩa còn 1-2 câu. Nói nó là gì, không nói nó làm gì.
4. Gộp các tên cùng nghĩa: giữ một tên, đưa tên còn lại vào `_Avoid_`.
5. Dọn gọn xong mới tính chuyện tách file. Tách file đang phình chỉ tạo ra nhiều file phình.

Glossary do agent viết mà không ai duyệt thì tệ hơn không có. Các phiên sau sẽ tin những điều sai trong đó.

## 6. Pruning ADRs

Nguồn là PR #1507. PR này ghi rõ là làm theo bài "Pruning ADRs" của khóa học.

1. Khi code đã đổi hướng, viết ADR mới cho quyết định hiện tại.
2. Ghi cách cũ vào Considered Options: "đã làm cách này, đã bỏ, vì...".
3. Xóa ADR cũ. Git vẫn giữ lịch sử.
4. Xóa cả ADR không đủ 3 điều kiện ở mục 4.
5. Bỏ Status.

PR này sinh ra từ một repo có 7 ADR ghi Proposed, nhưng 5 cái đã ship. Một agent đã suy luận sai vì đọc ADR cũ.

## Nguồn

- [Docs domain-modeling](https://github.com/mattpocock/skills/blob/main/docs/engineering/domain-modeling.md)
- [Docs grill-with-docs](https://github.com/mattpocock/skills/blob/main/docs/engineering/grill-with-docs.md)
- [Skill domain-modeling, gồm ADR-FORMAT và GLOSSARY-FORMAT](https://github.com/mattpocock/skills/tree/main/skills/engineering/domain-modeling)
- [PR #1507: xử lý ADR khi code đổi hướng](https://github.com/mattpocock/skills/pull/1507)
- [PR #1642: gắn thêm tên cho từ chung chung](https://github.com/mattpocock/skills/pull/1642)
- [Trang khóa học](https://www.aihero.dev/cohorts/software-factories-for-real-engineers-xdy1m)
