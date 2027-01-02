# Wayfinder theo Matt Pocock

File này viết tiếng Việt vì dành cho owner đọc và theo dõi. Agent cần luật gốc thì đọc skill `wayfinder`. Phần nói về một dự án cụ thể đã được bỏ ra. File này chỉ giữ phần dùng chung được cho mọi repo.

- **Ngày lấy nguồn:** 2026-12-25, repo `mattpocock/skills`, commit `688f28b1`.
- **Bản harness đang ghim (2026-12-26):** commit `3e16bfae`, cũ hơn bản trong file này. PR #1585, #1620 và #1621 chưa có trong bản đó.
- **Thứ tự mục:** theo phần 03 "Wayfinder" của khóa Software Factories for Real Engineers.
- **Giới hạn:** chưa ai xem video của khóa học. Nội dung lấy từ skill, trang docs và pull request công khai của Matt.
- **File liên quan:** [matt-domain-modeling.md](matt-domain-modeling.md).

## Từ cần nhớ

| Từ | Nghĩa |
| --- | --- |
| Destination | Đích của cả map, không phải đích của một phiên |
| Map | Một issue gốc, ghi tóm tắt và link tới các ticket con |
| Decision ticket | Issue con chứa một câu hỏi. Kết quả là một quyết định, không phải code |
| Fog | Điều biết là sẽ phải quyết, nhưng chưa hỏi được cho rõ |
| Frontier | Các ticket đang mở, không bị chặn và chưa ai nhận |
| HITL | Ticket phải có người thật trả lời |
| AFK | Ticket agent tự làm một mình được |

## 1. The Limits Of One Session

Agent chỉ suy luận tốt khi cuộc chat chưa quá dài, khoảng 150k token. Việc quá lớn sẽ vượt ngưỡng đó trước khi chốt xong mọi quyết định.

Wayfinder chuyển các quyết định ra issue tracker. Mỗi phiên chỉ đọc map tóm tắt và giải một ticket, nên không phải nhớ hết mọi thứ.

Mỗi ticket được chia vừa đủ cho một phiên 100k token.

## 2. Charting The Way

Wayfinder dùng để lên kế hoạch, không dùng để viết code. Map xong khi không còn gì phải quyết trước khi làm.

Thân map có 5 mục:

1. **Destination:** đích đến, viết trong 1-2 dòng.
2. **Notes:** ghi chú chung và các skill mà mọi phiên cần dùng.
3. **Decisions so far:** mỗi ticket đã đóng có một dòng tóm tắt kèm link.
4. **Not yet specified:** phần fog.
5. **Out of scope:** việc đã loại khỏi lần này, kèm lý do.

Cách phân biệt fog và ticket: nếu viết được câu hỏi rõ ràng ngay bây giờ thì tạo ticket. Chưa biết câu trả lời cũng không sao.

## 3. Chart The Map

Gõ `/wayfinder` kèm ý tưởng. Phiên đầu chỉ vẽ map:

1. Hỏi để chốt Destination trước tiên.
2. Hỏi rộng khắp các mảng, chưa đào sâu mảng nào. Nếu không thấy fog thì dừng, vì việc này không cần map.
3. Tạo issue map với label `wayfinder:map`.
4. Tạo các ticket đã rõ câu hỏi, sau đó mới nối ticket nào chặn ticket nào.
5. Chạy subagent cho từng ticket `research`.
6. Dừng. Phiên này không giải ticket nào khác.

Nên chọn đích nhỏ và có giới hạn. Một người dùng đã vẽ 27 ticket, làm tới ticket 13 thì các ticket còn lại không còn hợp lý.

## 4. Grilling Ticket (bài 1 và 2)

Đây là loại ticket mặc định, và là HITL. Agent hỏi, người thật trả lời. Agent tự trả lời câu hỏi của mình là làm sai luật.

Các bước cho một ticket:

1. Mở phiên mới, gõ `/wayfinder` kèm link map. Có thể chỉ định ticket, hoặc để agent lấy ticket đầu tiên trên frontier.
2. Agent tự assign ticket trước khi làm, để phiên khác không lấy trùng.
3. Agent chạy `grilling` và `domain-modeling`.
4. Agent ghi câu trả lời vào comment, đóng ticket, rồi thêm một dòng vào Decisions so far.
5. Phần fog nào đã rõ thì chuyển thành ticket mới.

Mỗi phiên chỉ giải **một ticket**. Chạy song song hai ticket hỏi đáp dễ bị hỏi lại điều vừa trả lời ở phiên kia.

Nguồn công khai không cho biết bài "Grilling Ticket 2" khác bài 1 ở đâu.

## 5. Task Ticket

Task ticket là việc tay phải làm xong thì mới quyết định tiếp được. Ví dụ: đăng ký dịch vụ, xin quyền truy cập, chuyển dữ liệu để xem nó ra sao.

Agent tự làm được thì làm. Không thì agent đưa checklist cho người làm.

Loại này hay bị dùng sai nhất. Agent dễ coi nó là một bước viết code. Ticket nào ghi "build X" thì gần như chắc chắn đặt sai loại.

## 6. Prototype Ticket

Dùng khi câu hỏi là "trông nó thế nào" hoặc "nó chạy ra sao", và nói chuyện không giải quyết được.

- **Hỏi về logic:** làm một file HTML bấm thử được.
- **Hỏi về giao diện:** làm vài bản khác hẳn nhau về bố cục, rồi chuyển qua lại để so sánh.

Prototype nằm trên branch `prototype/<name>`, không merge vào main. Ticket giữ link tới branch đó.

Người chọn phương án phải là mình. Đã có trường hợp agent làm 3 bản giao diện, tự chọn một bản rồi đóng ticket.

Matt khuyên prototype nhiều, vì nó làm lộ chỗ sai sớm trước khi các ticket sau dựa vào.

### Research ticket

Mục lục khóa học không có bài riêng cho loại này, nhưng skill có. Subagent tự đọc tài liệu bên ngoài và ghi kết quả vào branch `research/<name>`. Kết quả luôn phải qua một grilling ticket, để người thật quyết định nó có nghĩa gì.

## 7. Finish The Map

Map xong khi đủ cả hai điều kiện:

1. Không còn ticket nào đang mở.
2. Mục Not yet specified đã trống.

Điều kiện thứ hai mới thêm tháng 12. Trước đó có map đóng hết ticket nhưng còn 11 mục fog, và spec viết ra từ map đó phải bỏ đi.

Nếu một quyết định cũ hóa ra sai, hãy nói thẳng cho Wayfinder biết điều gì đã đổi. Nếu không, agent thường làm vòng quanh quyết định sai đó.

## 8. Spec → Implement

```text
/wayfinder → /to-spec #<map> → /to-tickets → /implement → /code-review → /retro
```

- Đưa cho `/to-spec` issue map, không đưa từng ticket.
- Ticket của Wayfinder là quyết định và đã đóng hết. `/to-tickets` mới tạo ticket để code.
- Đừng đi thẳng từ map sang `/implement`, vì sẽ mất chi tiết nằm trong các ticket. Chỉ làm vậy khi việc hóa ra rất nhỏ.
- Chạy `/to-spec` và `/to-tickets` trong cùng một phiên.

## 9. Grill vs Wayfinder vs Ship First

| Tình huống | Dùng |
| --- | --- |
| Chốt được mọi thứ trong một phiên | `/grill-with-docs` |
| Cần nhiều phiên và chưa thấy đường đi | `/wayfinder` |
| Đã quyết xong, việc vừa một phiên | `/implement` |
| Đã quyết xong, việc cần nhiều phiên | `/to-spec` rồi `/to-tickets` |

Hãy chọn theo **số phiên cần để lên kế hoạch**, không theo độ lớn của dự án. Wayfinder chậm và nặng hơn, nên dùng nó cho việc đã rõ là phí công.

Chưa tìm thấy nguồn công khai nào nói về "Ship First". Hai dòng cuối trong bảng lấy từ docs của `/to-spec`, có thể không trùng với bài học.

## Kiểm tra `docs/agents/issue-tracker.md` trước khi dùng

File này được chép vào repo lúc cài skill, nên có thể là bản cũ. Có hai chỗ Matt đã sửa:

1. **Frontier query:** bản cũ dùng `gh issue list`. Lệnh này mặc định chỉ trả về 30 issue, nên agent có thể bỏ sót ticket. Bản mới đọc thẳng sub-issue của map:

   ```bash
   gh api --paginate repos/{owner}/{repo}/issues/<map>/sub_issues --jq '.[] | select(.state == "open" and (.assignees | length) == 0 and .issue_dependencies_summary.blocked_by == 0) | "#\(.number) \(.title)"'
   ```

2. **Dòng Resolve:** bản cũ viết "append" vào map. Có agent hiểu là ghi xuống cuối map, làm quyết định rơi vào mục Out of scope. Bản mới ghi rõ là thêm dưới heading `## Decisions so far`.

## Dấu hiệu làm đúng

- Destination được chốt trước khi có ticket đầu tiên.
- Ticket nào cũng là một câu hỏi.
- Mỗi phiên đóng một ticket rồi dừng.
- Not yet specified ngắn dần.
- Phiên cuối dẫn tới một spec, không phải một pull request.

Nếu agent bắt đầu viết code giữa chừng, đọc lại mục Notes của map. Đã có agent tự ghi vào Notes rằng map này được phép viết code, rồi phiên sau làm theo.

## Nguồn

- [Docs wayfinder](https://github.com/mattpocock/skills/blob/main/docs/engineering/wayfinder.md)
- [Skill wayfinder](https://github.com/mattpocock/skills/blob/main/skills/engineering/wayfinder/SKILL.md)
- [Docs to-spec](https://github.com/mattpocock/skills/blob/main/docs/engineering/to-spec.md)
- [Docs prototype](https://github.com/mattpocock/skills/blob/main/docs/engineering/prototype.md)
- [Docs research](https://github.com/mattpocock/skills/blob/main/docs/engineering/research.md)
- [PR #1508: sửa Frontier query](https://github.com/mattpocock/skills/pull/1508)
- [PR #1585: ghi quyết định đúng heading](https://github.com/mattpocock/skills/pull/1585)
- [PR #1620: research luôn chặn một grilling ticket](https://github.com/mattpocock/skills/pull/1620)
- [PR #1621: map chỉ xong khi hết fog](https://github.com/mattpocock/skills/pull/1621)
- [Trang khóa học](https://www.aihero.dev/cohorts/software-factories-for-real-engineers-xdy1m)
