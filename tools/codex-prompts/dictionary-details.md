# Codex task: điền dữ liệu chi tiết cho trang từ điển /tu-dien/<từ>

## Bối cảnh
Trang `/tu-dien/<slug>` (view `application/views/spage/dictionary.php`) đã có sẵn khung các mục:
Phát âm (IPA UK/US, nghe, nghe chậm, mẹo phát âm) · Nghĩa & cách dùng theo từ loại (kèm ví dụ) ·
Các dạng của từ · Cụm từ thường gặp · Thành ngữ · Lưu ý khi dùng / Dễ nhầm với · Từ đồng nghĩa, trái nghĩa, liên quan.
Mục nào không có dữ liệu thì tự ẩn. Trang cũng hiện sẵn phần "X tiếng Anh là gì?" lấy từ `vi-en.json` (nếu có); khi bạn điền ví dụ/cụm từ/dạng từ thì phần trùng bên đó tự ẩn, nên hãy điền đầy đủ. **Việc của bạn chỉ là điền dữ liệu JSON, KHÔNG sửa PHP/CSS/JS.**

Dữ liệu đọc bởi `Home::dictionaryDetail()` từ:
`application/views/spage/library/dictionary-details/<chữ cái đầu của slug>.json` (slug bắt đầu bằng số → `0.json`).
Mỗi file là một object `{ "<slug>": { ... }, ... }`. Slug phải là khóa có trong
`application/views/spage/library/dictionary.json` (giá trị ở đó là `[từ, nghĩa ngắn]`).

## Định dạng một từ
Xem mẫu đầy đủ: `tools/seo/dictionary-details/example-aunt.json`.

| Khóa | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `ipa` | `{ "uk": "/.../", "us": "/.../" }` | ít nhất 1 | IPA chuẩn, có dấu `/` hai đầu, dấu nhấn `ˈ ˌ` |
| `syllables` | string | nên có | tách âm tiết bằng `·`, vd `"di·no·saur"` |
| `level` | `A1`…`C2` | nên có | CEFR ước lượng; không chắc thì bỏ |
| `pronunciation_tips` | string[] | nên có (1–3) | tiếng Việt: âm khó, trọng âm, khác biệt UK/US, từ dễ đọc nhầm |
| `senses` | object[] | **có, ≥1** | mỗi nghĩa: `pos`, `vi`, `definition`?, `pattern`?, `examples` |
| `senses[].pos` | string | có | một trong: noun, verb, adjective, adverb, pronoun, preposition, conjunction, determiner, exclamation, phrasal verb, modal verb, idiom, phrase, number, abbreviation, prefix, suffix |
| `senses[].vi` | string | có | nghĩa tiếng Việt ngắn gọn |
| `senses[].definition` | string | nên có | giải thích nghĩa bằng tiếng Việt, 1 câu |
| `senses[].pattern` | string | tùy | cấu trúc hay đi kèm, vd `"be afraid of + N/V-ing"` |
| `senses[].examples` | `{en, vi}[]` | **tổng ≥2 câu cho cả từ** | 2–3 câu mỗi nghĩa chính |
| `forms` | `{label, form, ipa?}[]` | nếu có | label tiếng Việt: Số nhiều, Quá khứ, Quá khứ phân từ, V-ing, Ngôi 3 số ít, So sánh hơn, So sánh nhất, Danh từ, Tính từ, Trạng từ… |
| `collocations` | `{en, vi, example?}[]` | 3–6 nếu có | cụm từ hay đi cùng; `example` là câu tiếng Anh ngắn |
| `idioms` | `{en, vi, example?}[]` | chỉ khi thật sự phổ biến | không bịa thành ngữ |
| `usage_notes` | string[] | nên có (1–3) | lỗi người Việt hay mắc, sắc thái, trang trọng/thân mật, đếm được/không… |
| `confusables` | `{word, note}[]` | nếu có | từ dễ nhầm (phát âm/chính tả/nghĩa) |
| `synonyms` / `antonyms` / `related` | string[] | nếu có | từ tiếng Anh đơn thuần (≤8 mỗi loại); nếu từ có trong dictionary.json trang sẽ tự link |

Không thêm khóa khác. Không dùng HTML hay ký tự `<` `>` trong chuỗi. Tiếng Việt có dấu, tự nhiên.

## Thứ tự làm
`tools/seo/dictionary-details/priority.txt` (7.564 slug): 1.000 từ thông dụng trước, rồi các từ trong trang chủ đề
`/tu-vung/*`, rồi phần còn lại. Làm theo thứ tự đó, mỗi lượt khoảng 100–200 từ.

Gợi ý nguồn có sẵn trong repo (để IPA/ví dụ thống nhất với site): các trang `application/views/spage/library/tu-vung__*.html`
có khối `<h3 class="wrap"><a ... href="/tu-dien/<slug>" lang="en">…</a><span>/ipa/</span></h3>` kèm từ loại và một câu ví dụ;
`tools/seo/vi-en/build-seed.py` có sẵn đoạn code trích các khối này.

## Chất lượng và bản quyền
- Tự viết ví dụ, giải thích, ghi chú. **Không sao chép** câu chữ từ từ điển khác (Oxford, Cambridge, dunno.ai, Laban…).
- IPA phải đúng; không chắc giọng nào thì chỉ ghi giọng chắc chắn.
- Nghĩa phải khớp với nghĩa ngắn trong dictionary.json; từ nhiều nghĩa thì liệt kê các nghĩa phổ biến nhất (tối đa ~4).
- Câu ví dụ ngắn (≤15 từ), dễ hiểu cho người học cơ bản, bối cảnh Việt Nam khi phù hợp.
- Không bịa collocation/idiom hiếm. Thiếu thì để mảng rỗng hoặc bỏ khóa.

## Kiểm tra (bắt buộc trước khi kết thúc mỗi lượt)
```
python tools/seo/dictionary-details/check.py           # phải "0 từ có lỗi"
python tools/seo/dictionary-details/check.py --status  # tiến độ
```
Mở thử vài trang, vd `http://localhost:8000/tu-dien/aunt`, xem các mục hiển thị đúng.

## Không được làm
- Không sửa code PHP/CSS/JS, `dictionary.json`, `index.json`, sitemap.
- Không bỏ `noindex` của trang từ (các trang này cố ý không index).
- Không commit.
