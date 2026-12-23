// Bài kiểm tra trình độ (diagnostic test) A1 → C1: 8 câu mỗi chặng, đạt 6/8 thì lên chặng.
(() => {
    'use strict';
    const app = document.querySelector('[data-dx-app]');
    const startBtn = document.querySelector('[data-dx-start]');
    if (!app || !startBtn) return;

    const G = '/ngu-phap-tieng-anh/';
    const SKILLS = { grammar: 'Ngữ pháp', vocab: 'Từ vựng', reading: 'Đọc hiểu', listening: 'Nghe' };
    const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
    const LEVEL_NAMES = { 'Pre-A1': 'Mới bắt đầu', A1: 'Sơ cấp', A2: 'Sơ trung cấp', B1: 'Trung cấp', B2: 'Trung cao cấp', C1: 'Cao cấp' };
    const PASS = 0.75;
    const STORE = 'mce.levelTest';

    // Ngân hàng câu hỏi. Mỗi lần làm, mỗi chặng rút ngẫu nhiên 3 ngữ pháp + 2 từ vựng + 1 đoạn đọc (2 câu) + 1 câu nghe,
    // ưu tiên câu chưa gặp ở các lần trước. Đáp án đúng luôn đứng đầu mảng đáp án, được xáo khi hiển thị.
    // g: [chủ điểm, link, câu hỏi, đáp án, giải thích]   v: như g   r: { t, u, p: đoạn văn, qs: [[câu hỏi, đáp án, giải thích]] }
    // l: [câu đọc, câu hỏi, đáp án, giải thích, chủ điểm, link]
    const HEARD = 'Bạn nghe được câu nào?';
    const MEANT = 'Người nói có ý gì?';
    const DATA = /*BANK*/{
        A1: {
            g: [
                ["Động từ to be", G + "nen-tang/dong-tu-to-be", "She ___ a teacher.", ["is", "are", "am", "be"], "Chủ ngữ số ít “she” đi với “is”."],
                ["Thì hiện tại đơn", G + "cac-thi/hien-tai-don", "My brother ___ football every Sunday.", ["plays", "play", "playing", "is play"], "Thói quen lặp lại dùng hiện tại đơn; ngôi thứ ba số ít thêm -s."],
                ["There is / There are", G + "nen-tang/there-is-there-are", "There ___ two cats in the garden.", ["are", "is", "be", "has"], "“Two cats” là số nhiều nên dùng “there are”."],
                ["Mạo từ a, an, the", G + "nen-tang/mao-tu-a-an-the", "I have ___ umbrella in my bag.", ["an", "a", "some", "two"], "“Umbrella” bắt đầu bằng nguyên âm nên dùng “an”."],
                ["Đại từ nhân xưng", G + "nen-tang/dai-tu-nhan-xung", "This is my sister. ___ is nine years old.", ["She", "Her", "He", "They"], "Làm chủ ngữ, chỉ một bạn gái: “She”."],
                ["Tính từ sở hữu", G + "nen-tang/tinh-tu-so-huu-dai-tu-so-huu", "Tom has a new bike. ___ bike is blue.", ["His", "He", "Him", "Her"], "Đứng trước danh từ, chỉ của Tom: tính từ sở hữu “his”."],
                ["Can và could", G + "dong-tu-khuyet-thieu/can-va-could", "I ___ swim very well.", ["can", "cans", "am can", "can to"], "Can + động từ nguyên mẫu, không thêm -s, không có “to”."],
                ["Giới từ chỉ thời gian", G + "tu-loai/gioi-tu-chi-thoi-gian", "We have English ___ Monday.", ["on", "in", "at", "to"], "Trước thứ trong tuần dùng “on”."],
                ["Câu phủ định", G + "cac-loai-cau/cau-khang-dinh-va-phu-dinh", "He ___ like milk.", ["doesn’t", "don’t", "isn’t", "not"], "Ngôi thứ ba số ít, động từ thường: doesn’t + V."],
                ["Câu hỏi Wh-", G + "cach-dat-cau-hoi/cau-hoi-wh", "___ do you live? – In Hanoi.", ["Where", "What", "Who", "When"], "Hỏi nơi chốn dùng “Where”."],
                ["Danh từ số nhiều", G + "nen-tang/danh-tu-so-it-so-nhieu", "I have two ___.", ["children", "childs", "child", "childrens"], "Child có số nhiều bất quy tắc: children."],
                ["This, that, these, those", G + "nen-tang/this-that-these-those", "___ are my new shoes.", ["These", "This", "That", "It"], "“Shoes” số nhiều, ở gần nên dùng “these”."],
            ],
            v: [
                ["Từ vựng trái cây", "/tu-vung/trai-cay", "Which word is a fruit?", ["banana", "table", "pencil", "shirt"], "“Banana” là quả chuối; các từ còn lại là đồ vật."],
                ["Tính từ miêu tả", "/tu-vung/tinh-tu-mieu-ta", "The opposite of “hot” is ___.", ["cold", "big", "old", "tall"], "Hot (nóng) trái nghĩa với cold (lạnh)."],
                ["Màu sắc", "/tu-vung/mau-sac-hinh-dang", "Which word is a colour?", ["green", "chair", "happy", "run"], "Green là màu xanh lá."],
                ["Gia đình", "/tu-vung/gia-dinh-con-nguoi", "Your mother’s mother is your ___.", ["grandmother", "aunt", "sister", "daughter"], "Mẹ của mẹ là bà: grandmother."],
                ["Cơ thể", "/tu-vung/co-the", "We see with our ___.", ["eyes", "ears", "hands", "feet"], "Eyes là mắt."],
                ["Ngày trong tuần", "/tu-vung/ngay-tuan-thang-mua", "The day after Monday is ___.", ["Tuesday", "Sunday", "Thursday", "Friday"], "Thứ Hai (Monday) rồi đến thứ Ba (Tuesday)."],
                ["Con vật", "/tu-vung/con-vat", "Which animal can fly?", ["a bird", "a fish", "a cow", "a dog"], "Bird là con chim."],
            ],
            r: [
                { t: "Đọc hiểu câu ngắn", u: "/hoc-tieng-anh-cho-nguoi-mat-goc", p: "Hi, I’m Lan. I am ten years old. I live in Da Nang with my parents and my little brother. I go to school by bike, and after school I often play badminton with my friends.", qs: [
                    ["How does Lan go to school?", ["By bike", "By bus", "On foot", "By car"], "“I go to school by bike.”"],
                    ["Who does Lan live with?", ["Her parents and her brother", "Her grandparents", "Her friends", "Her teacher"], "“I live in Da Nang with my parents and my little brother.”"],
                ] },
                { t: "Đọc hiểu câu ngắn", u: "/hoc-tieng-anh-cho-nguoi-mat-goc", p: "This is my room. It is small but nice. There is a bed, a desk and a big window. My cat, Mimi, often sleeps on my bed. I do my homework at the desk every evening.", qs: [
                    ["Where does Mimi often sleep?", ["On the bed", "Under the desk", "By the window", "In the kitchen"], "“My cat, Mimi, often sleeps on my bed.”"],
                    ["What does the writer do at the desk?", ["Homework", "Sleep", "Eat dinner", "Play with the cat"], "“I do my homework at the desk every evening.”"],
                ] },
                { t: "Đọc hiểu câu ngắn", u: "/hoc-tieng-anh-cho-nguoi-mat-goc", p: "Tom gets up at six o’clock. He has bread and milk for breakfast. Then he goes to work by bus. In the evening, he cooks dinner and watches TV with his wife.", qs: [
                    ["What does Tom have for breakfast?", ["Bread and milk", "Rice and eggs", "Only coffee", "Noodles"], "“He has bread and milk for breakfast.”"],
                    ["Who does Tom watch TV with?", ["His wife", "His son", "His friends", "His mother"], "“He… watches TV with his wife.”"],
                ] },
            ],
            l: [
                ["I have a red bag.", HEARD, ["I have a red bag.", "I have a bed bag.", "I had a red bag.", "I have a red cap."], "Câu đọc: “I have a red bag.” (Tôi có một cái túi màu đỏ.)", "Nghe câu đơn giản", "/luyen-nghe-tieng-anh"],
                ["My sister is twelve years old.", HEARD, ["My sister is twelve years old.", "My sister is twenty years old.", "My sister is eleven years old.", "My sister was twelve years old."], "Câu đọc: “My sister is twelve years old.”", "Nghe số đếm", "/tu-vung/so-dem-thoi-gian"],
                ["The cat is under the table.", HEARD, ["The cat is under the table.", "The cat is on the table.", "The hat is under the table.", "The cat is under the chair."], "Câu đọc: “The cat is under the table.” (Con mèo ở dưới gầm bàn.)", "Giới từ chỉ nơi chốn", G + "tu-loai/gioi-tu-chi-noi-chon"],
                ["We go to school at seven.", HEARD, ["We go to school at seven.", "We go to school at eleven.", "We go to the pool at seven.", "We went to school at seven."], "Câu đọc: “We go to school at seven.”", "Nghe câu đơn giản", "/luyen-nghe-tieng-anh"],
            ],
        },
        A2: {
            g: [
                ["Thì quá khứ đơn", G + "cac-thi/qua-khu-don", "We ___ to the cinema last night.", ["went", "go", "goes", "have gone"], "“Last night” là thời điểm đã qua: quá khứ đơn “went”."],
                ["Thì hiện tại tiếp diễn", G + "cac-thi/hien-tai-tiep-dien", "Look! The children ___ in the park.", ["are playing", "play", "plays", "played"], "“Look!” báo hiệu việc đang diễn ra: hiện tại tiếp diễn."],
                ["So sánh hơn", G + "so-sanh/so-sanh-hon", "This book is ___ than that one.", ["more interesting", "interestinger", "most interesting", "as interesting"], "Tính từ dài: more + adj + than."],
                ["Tương lai gần be going to", G + "cac-thi/tuong-lai-gan-be-going-to", "Look at those dark clouds! It ___ rain.", ["is going to", "going to", "is go to", "goes to"], "Dự đoán có dấu hiệu rõ ràng: be going to + V."],
                ["So sánh nhất", G + "so-sanh/so-sanh-nhat", "Mount Everest is ___ mountain in the world.", ["the highest", "higher", "the most high", "highest"], "Tính từ ngắn so sánh nhất: the + adj-est."],
                ["Thì quá khứ tiếp diễn", G + "cac-thi/qua-khu-tiep-dien", "I ___ TV when the phone rang.", ["was watching", "watched", "am watching", "were watching"], "Việc đang diễn ra thì việc khác xen vào: was/were + V-ing."],
                ["Danh từ đếm được, không đếm được", G + "nen-tang/danh-tu-dem-duoc-va-khong-dem-duoc", "How ___ water do you drink every day?", ["much", "many", "lot", "few"], "Water không đếm được nên dùng “how much”."],
                ["Should và ought to", G + "dong-tu-khuyet-thieu/should-va-ought-to", "You look tired. You ___ go to bed early.", ["should", "should to", "ought", "musts"], "Lời khuyên: should + V nguyên mẫu."],
                ["Tính từ và trạng từ", G + "tu-loai/tinh-tu-va-trang-tu", "She speaks English very ___.", ["well", "good", "goodly", "nice"], "Bổ nghĩa cho động từ “speaks” cần trạng từ: well."],
                ["Must và have to", G + "dong-tu-khuyet-thieu/must-va-have-to", "Yesterday I ___ get up early for my exam.", ["had to", "must", "have to", "musted"], "Must không có dạng quá khứ; dùng “had to”."],
                ["Câu hỏi quá khứ", G + "cac-thi/qua-khu-don", "___ you at home last night?", ["Were", "Did", "Was", "Are"], "Câu hỏi với to be ở quá khứ, chủ ngữ “you”: Were."],
                ["Trạng từ chỉ tần suất", G + "tu-loai/trang-tu-chi-tan-suat", "She ___ late for class.", ["is never", "never is", "does never", "never does be"], "Trạng từ tần suất đứng sau động từ to be."],
            ],
            v: [
                ["Từ vựng sức khoẻ", "/tu-vung/suc-khoe-y-te", "I need to ___ an appointment with the doctor.", ["make", "do", "go", "say"], "Cụm cố định: make an appointment (đặt lịch hẹn)."],
                ["Từ vựng nghề nghiệp", "/tu-vung/nghe-nghiep", "A person who looks after patients in a hospital is a ___.", ["nurse", "pilot", "farmer", "chef"], "Nurse là y tá."],
                ["Thời tiết", "/tu-vung/thoi-tiet-mua", "It’s very ___ today. Take an umbrella.", ["rainy", "sunny", "dry", "hot"], "Mang ô vì trời mưa: rainy."],
                ["Borrow và lend", "/hoc-tu-vung-tieng-anh", "Can I ___ your pen? I’ll give it back after class.", ["borrow", "lend", "keep", "sell"], "Borrow: mượn (của ai); lend: cho mượn."],
                ["Du lịch", "/tu-vung/du-lich", "I’d like to ___ a room for two nights, please.", ["book", "buy", "rent out", "pay"], "Book a room: đặt phòng."],
                ["Nghề nghiệp", "/tu-vung/nghe-nghiep", "A ___ cooks food in a restaurant.", ["chef", "waiter", "driver", "cashier"], "Chef là đầu bếp; waiter chỉ phục vụ."],
                ["Mua sắm", "/tu-vung/mua-sam-tien-bac", "These jeans are too small. Do you have them in a bigger ___?", ["size", "price", "colour", "shop"], "Hỏi cỡ lớn hơn: a bigger size."],
            ],
            r: [
                { t: "Đọc hiểu thư, tin nhắn", u: "/luyen-dich-cau-tieng-anh", p: "Dear Minh, thanks for your email. I’m sorry I can’t come to your party on Saturday. My grandmother is ill, so we are visiting her in Hue this weekend. Can we meet next week instead? I’ll call you on Monday. – Nam", qs: [
                    ["Why can’t Nam go to the party?", ["He is visiting his sick grandmother.", "He is ill.", "He has to work.", "He doesn’t like parties."], "“My grandmother is ill, so we are visiting her in Hue.”"],
                    ["What will Nam do on Monday?", ["Call Minh", "Visit Hue", "Go to a party", "Send an email"], "“I’ll call you on Monday.”"],
                ] },
                { t: "Đọc hiểu thông báo", u: "/luyen-dich-cau-tieng-anh", p: "CITY LIBRARY – NEW OPENING HOURS. From 1 March, the library will open from 8 a.m. to 8 p.m. on weekdays and from 9 a.m. to 5 p.m. on Saturdays. It will be closed on Sundays. Children under 12 must come with an adult.", qs: [
                    ["When is the library closed?", ["On Sundays", "On Saturdays", "On weekdays", "In March"], "“It will be closed on Sundays.”"],
                    ["Who must come with an adult?", ["Children under 12", "All students", "Visitors on Saturdays", "New members"], "“Children under 12 must come with an adult.”"],
                ] },
                { t: "Đọc hiểu đoạn kể chuyện", u: "/luyen-dich-cau-tieng-anh", p: "Last summer, Hoa went to Phu Quoc with her family. They stayed in a small hotel near the beach. Every morning they swam in the sea, and in the afternoon they visited markets and tried seafood. Hoa’s favourite day was when they took a boat trip to see the islands.", qs: [
                    ["Where did Hoa’s family stay?", ["In a small hotel near the beach", "With some friends", "In a big hotel in the city", "On a boat"], "“They stayed in a small hotel near the beach.”"],
                    ["What did Hoa like best?", ["The boat trip", "Swimming in the sea", "The markets", "The seafood"], "“Hoa’s favourite day was when they took a boat trip.”"],
                ] },
            ],
            l: [
                ["Could you tell me where the station is?", HEARD, ["Could you tell me where the station is?", "Could you tell me when the station opens?", "Can you take me to the station?", "Could you tell me where the stadium is?"], "Câu đọc: “Could you tell me where the station is?”", "Nghe câu hỏi đường", "/luyen-nghe-tieng-anh"],
                ["I usually have lunch at half past twelve.", HEARD, ["I usually have lunch at half past twelve.", "I usually have lunch at twelve.", "I usually had lunch at half past two.", "I never have lunch at half past twelve."], "Câu đọc: “I usually have lunch at half past twelve.” (12 giờ 30)", "Nghe giờ giấc", "/tu-vung/so-dem-thoi-gian"],
                ["Turn left at the bank and go straight on.", HEARD, ["Turn left at the bank and go straight on.", "Turn right at the bank and go straight on.", "Turn left at the park and go straight on.", "Turn left at the bank and stop there."], "Câu đọc: “Turn left at the bank and go straight on.”", "Nghe chỉ đường", "/tu-vung/dia-diem-trong-thanh-pho"],
                ["How much are these shoes?", HEARD, ["How much are these shoes?", "How much is this shirt?", "How many shoes are there?", "How much were these shoes?"], "Câu đọc: “How much are these shoes?” (Đôi giày này giá bao nhiêu?)", "Nghe hỏi giá", "/tu-vung/mua-sam-tien-bac"],
            ],
        },
        B1: {
            g: [
                ["Thì hiện tại hoàn thành", G + "cac-thi/hien-tai-hoan-thanh", "I ___ here since 2019.", ["have lived", "live", "am living", "lived"], "“Since 2019”: bắt đầu trong quá khứ, kéo dài tới nay."],
                ["Câu điều kiện loại 1", G + "cau-dieu-kien/cau-dieu-kien-loai-1", "If it rains tomorrow, we ___ at home.", ["will stay", "would stay", "stayed", "stay will"], "If + hiện tại đơn, will + V."],
                ["Câu bị động", G + "cau-bi-dong/bi-dong-thi-qua-khu-don", "The letter ___ yesterday.", ["was sent", "sent", "is sent", "has sent"], "Lá thư được gửi: bị động quá khứ was + V3."],
                ["Used to", G + "dang-cua-dong-tu/used-to", "I ___ live in the countryside, but now I live in the city.", ["used to", "use to", "am used to", "was used"], "Thói quen/trạng thái trong quá khứ nay không còn: used to + V."],
                ["Mệnh đề quan hệ", G + "menh-de-va-cau-phuc/menh-de-quan-he", "The woman ___ lives next door is a doctor.", ["who", "which", "whose", "whom"], "Thay cho người, làm chủ ngữ: who."],
                ["To V và V-ing", G + "dang-cua-dong-tu/to-v-va-v-ing", "I’m looking forward to ___ you again.", ["seeing", "see", "saw", "have seen"], "Look forward to + V-ing (“to” là giới từ)."],
                ["Câu điều kiện loại 2", G + "cau-dieu-kien/cau-dieu-kien-loai-2", "If I ___ rich, I would travel around the world.", ["were", "am", "will be", "would be"], "Giả định trái hiện tại: If + quá khứ (were), would + V."],
                ["Câu tường thuật", G + "menh-de-va-cau-phuc/cau-tuong-thuat", "She said that she ___ tired.", ["was", "is being", "were", "has"], "Tường thuật lùi thì: am/is → was."],
                ["Since và for", G + "phan-biet/since-va-for", "They have known each other ___ ten years.", ["for", "since", "during", "from"], "Khoảng thời gian (ten years) dùng “for”."],
                ["Too và enough", G + "phan-biet/so-such-too-enough", "This coffee is too hot ___.", ["to drink", "drinking", "for drink", "drink"], "Too + adj + to V."],
                ["Although, despite", G + "phan-biet/although-despite-in-spite-of", "___ it was raining, we went out.", ["Although", "Despite", "Because", "However"], "Trước một mệnh đề (it was raining) dùng “although”."],
                ["Quá khứ đơn và hiện tại hoàn thành", G + "phan-biet/qua-khu-don-va-hien-tai-hoan-thanh", "I ___ that film last week.", ["saw", "have seen", "had seen", "have saw"], "Có thời điểm xác định trong quá khứ (last week): quá khứ đơn."],
            ],
            v: [
                ["Cụm động từ", G + "dang-cua-dong-tu/cum-dong-tu", "Can you ___ the music down? I’m trying to sleep.", ["turn", "put", "take", "give"], "Turn down: vặn nhỏ (âm lượng)."],
                ["Từ vựng công sở", "/tu-vung/van-phong-cong-so", "The meeting was ___ until next Friday because the manager was ill.", ["postponed", "prevented", "pretended", "protected"], "Postpone: hoãn lại."],
                ["Tính cách", "/tu-vung/cam-xuc-tinh-cach", "She’s very ___. She always tells the truth.", ["honest", "lazy", "rude", "shy"], "Honest: trung thực."],
                ["Cụm động từ", G + "dang-cua-dong-tu/cum-dong-tu", "I’m looking ___ my keys. Have you seen them?", ["for", "after", "up", "into"], "Look for: tìm kiếm."],
                ["Du lịch", "/tu-vung/du-lich", "Our flight was ___ for three hours because of the storm.", ["delayed", "landed", "missed", "arrived"], "Delayed: bị hoãn, trễ giờ."],
                ["Kết hợp từ", "/hoc-tu-vung-tieng-anh", "Could you ___ me a favour and close the window?", ["do", "make", "give", "have"], "Collocation: do somebody a favour (giúp ai một việc)."],
                ["Rise và raise", "/hoc-tu-vung-tieng-anh", "Prices have ___ a lot this year.", ["risen", "raised", "arisen", "rose"], "Rise (tăng, nội động từ) – rose – risen."],
            ],
            r: [
                { t: "Đọc hiểu đoạn thông tin", u: "/luyen-dich-cau-tieng-anh", p: "Many people believe working from home is always easier. However, a recent survey of 2,000 office workers found that although most enjoyed not having to travel to work, nearly half said they felt lonely and found it harder to separate their job from their personal life.", qs: [
                    ["What did most workers like about working from home?", ["Not having to travel to work", "Feeling less lonely", "Working fewer hours", "Earning more money"], "“Most enjoyed not having to travel to work.”"],
                    ["What problem did nearly half of the workers mention?", ["Feeling lonely", "Long journeys", "Noisy offices", "Low pay"], "“Nearly half said they felt lonely…”"],
                ] },
                { t: "Đọc hiểu email", u: "/luyen-dich-cau-tieng-anh", p: "Dear Customer, thank you for your order. Unfortunately, the blue jacket you ordered is out of stock in size M. We can send you the same jacket in black now, or you can wait two weeks until the blue one is available again. Please reply to this email to let us know which you would prefer.", qs: [
                    ["What is the problem?", ["The blue jacket in size M is not available.", "The jacket arrived damaged.", "The order went to the wrong address.", "The price has gone up."], "“The blue jacket you ordered is out of stock in size M.”"],
                    ["What does the customer need to do?", ["Reply and choose an option", "Pay some extra money", "Send the jacket back", "Order a different size"], "“Please reply to this email to let us know which you would prefer.”"],
                ] },
                { t: "Đọc hiểu thông báo", u: "/luyen-dich-cau-tieng-anh", p: "Volunteers are needed for the city’s annual clean-up day on 12 May. No experience is necessary – just bring comfortable shoes and a bottle of water. Gloves and bags will be provided. Everyone who takes part will receive a free T-shirt, and lunch will be served in the park at 1 p.m.", qs: [
                    ["What should volunteers bring?", ["Comfortable shoes and water", "Gloves and bags", "A T-shirt", "Their own lunch"], "“Just bring comfortable shoes and a bottle of water.”"],
                    ["Which statement is true?", ["Volunteers do not need any experience.", "Volunteers must pay for lunch.", "The event takes place every month.", "Only experienced people can join."], "“No experience is necessary.”"],
                ] },
            ],
            l: [
                ["I’d rather stay in tonight, if you don’t mind.", "Người nói muốn làm gì?", ["Ở nhà tối nay", "Đi chơi tối nay", "Ra phố tối nay", "Đi ngủ thật sớm"], "“I’d rather stay in tonight” = tôi muốn ở nhà tối nay hơn.", "Nghe ý người nói", "/luyen-nghe-tieng-anh"],
                ["Sorry, I can’t make it on Friday. How about Saturday instead?", "Người nói muốn làm gì?", ["Đổi buổi hẹn sang thứ Bảy", "Huỷ hẳn buổi hẹn", "Gặp vào thứ Sáu", "Hỏi thứ Bảy có rảnh để làm thêm"], "“Can’t make it on Friday… How about Saturday?” = không đến được thứ Sáu, đề nghị thứ Bảy.", "Nghe ý người nói", "/1000-cau-tieng-anh-giao-tiep"],
                ["I’ve been waiting here for over half an hour.", MEANT, ["Họ đã đợi hơn 30 phút.", "Họ vừa mới đến.", "Họ sẽ đợi thêm 30 phút.", "Họ đã đợi một tiếng rưỡi."], "“For over half an hour” = hơn nửa tiếng.", "Thì hiện tại hoàn thành tiếp diễn", G + "cac-thi/hien-tai-hoan-thanh-tiep-dien"],
                ["Could you keep an eye on my bag while I get a coffee?", "Người nói nhờ việc gì?", ["Trông giúp cái túi", "Mua giúp cà phê", "Tìm cái túi bị mất", "Mang túi về nhà"], "Keep an eye on something = trông chừng giúp.", "Thành ngữ thông dụng", "/1000-cau-tieng-anh-giao-tiep"],
            ],
        },
        B2: {
            g: [
                ["Thì quá khứ hoàn thành", G + "cac-thi/qua-khu-hoan-thanh", "By the time we arrived, the film ___.", ["had already started", "already started", "has already started", "was already starting"], "Việc xảy ra trước một mốc trong quá khứ: had + V3."],
                ["Câu ước với wish", G + "cau-dieu-kien/cau-uoc-wish", "I wish I ___ more time to travel.", ["had", "have", "will have", "am having"], "Ước trái với hiện tại: wish + quá khứ đơn."],
                ["Cấu trúc suggest", G + "dang-cua-dong-tu/cau-truc-suggest-recommend-advise", "She suggested ___ a taxi to the airport.", ["taking", "to take", "take", "to taking"], "Suggest + V-ing."],
                ["Bị động đặc biệt", G + "cau-bi-dong/bi-dong-dac-biet", "He is said ___ very rich.", ["to be", "being", "be", "that he is"], "S + is said + to V."],
                ["Câu điều kiện loại 3", G + "cau-dieu-kien/cau-dieu-kien-loai-3", "If she had studied harder, she ___ the exam.", ["would have passed", "would pass", "had passed", "will pass"], "Trái với quá khứ: If + had V3, would have V3."],
                ["Câu điều kiện hỗn hợp", G + "cau-dieu-kien/cau-dieu-kien-hon-hop", "If I had taken that job, I ___ in London now.", ["would be living", "would have lived", "will live", "had lived"], "Điều kiện quá khứ, kết quả hiện tại (“now”): would + V."],
                ["Modal perfect", G + "dong-tu-khuyet-thieu/modal-perfect", "He isn’t here yet. He ___ missed the bus.", ["must have", "must", "should", "can have"], "Suy đoán chắc chắn về quá khứ: must have + V3."],
                ["Mệnh đề quan hệ rút gọn", G + "menh-de-va-cau-phuc/menh-de-quan-he-rut-gon", "The man ___ next to me on the plane was a famous actor.", ["sitting", "sat", "who sitting", "was sitting"], "Rút gọn mệnh đề chủ động: who was sitting → sitting."],
                ["Câu hỏi gián tiếp", G + "cach-dat-cau-hoi/cau-hoi-gian-tiep", "Could you tell me where ___?", ["the post office is", "is the post office", "does the post office", "the post office does be"], "Câu hỏi gián tiếp giữ trật tự câu khẳng định: S + V."],
                ["Be used to", G + "dang-cua-dong-tu/be-used-to-va-get-used-to", "I’m not used to ___ up so early.", ["getting", "get", "got", "have got"], "Be used to + V-ing: quen với việc gì."],
                ["Thể sai khiến", G + "nang-cao/cau-che", "I had my hair ___ yesterday.", ["cut", "cutting", "to cut", "cuts"], "Have something + V3: nhờ người khác làm."],
                ["So, such", G + "phan-biet/so-such-too-enough", "It was ___ a good film that we watched it twice.", ["such", "so", "too", "very"], "Such + a + adj + noun + that…"],
            ],
            v: [
                ["Cụm động từ", G + "dang-cua-dong-tu/cum-dong-tu", "The company is going to ___ 200 new staff next year.", ["take on", "take off", "take after", "take up"], "Take on (staff): tuyển thêm người."],
                ["Từ vựng học thuật", "/hoc-tu-vung-tieng-anh", "His argument was so ___ that everyone in the room agreed with him.", ["convincing", "confusing", "considerate", "conventional"], "Convincing: thuyết phục."],
                ["Kết hợp từ", "/hoc-tu-vung-tieng-anh", "The new rules will ___ effect next month.", ["take", "make", "give", "have"], "Take effect: có hiệu lực."],
                ["Cụm động từ", G + "dang-cua-dong-tu/cum-dong-tu", "He applied for the job, but he was ___ because he had no experience.", ["turned down", "turned up", "turned over", "turned in"], "Turn down: từ chối."],
                ["Kết hợp từ", "/hoc-tu-vung-tieng-anh", "Despite all the problems, the team managed to ___ the deadline.", ["meet", "arrive", "succeed", "win"], "Meet a deadline: kịp hạn chót."],
                ["Từ vựng học thuật", "/hoc-tu-vung-tieng-anh", "The report shows a growing ___ between rich and poor.", ["gap", "hole", "space", "break"], "The gap between rich and poor: khoảng cách giàu nghèo."],
                ["Tiền tố phủ định", "/hoc-tu-vung-tieng-anh", "Once it is signed, the decision is ___: it cannot be changed.", ["irreversible", "irresponsible", "irrelevant", "irregular"], "Irreversible: không thể đảo ngược."],
            ],
            r: [
                { t: "Đọc hiểu ý chính", u: "/luyen-dich-cau-tieng-anh", p: "Urban gardens are often praised for providing fresh food, but their greatest value may be social. Researchers who studied community gardens in three cities found that residents who took part knew far more of their neighbours, and areas with gardens saw a small drop in reported crime. The authors caution, however, that the gardens alone could not explain the change.", qs: [
                    ["According to the text, what may be the greatest value of urban gardens?", ["Bringing neighbours together", "Producing cheap food", "Reducing air pollution", "Creating new jobs"], "“Their greatest value may be social… residents knew far more of their neighbours.”"],
                    ["What do the authors warn about?", ["The gardens may not be the only reason crime fell.", "Gardens can increase crime.", "Fresh food from gardens is unsafe.", "Few residents took part."], "“The gardens alone could not explain the change.”"],
                ] },
                { t: "Đọc hiểu ý chính", u: "/luyen-dich-cau-tieng-anh", p: "Sleep researchers have long known that teenagers’ body clocks shift during adolescence, making it difficult for them to fall asleep before 11 p.m. When a group of schools moved their start time from 8:00 to 9:00, attendance improved and students reported feeling less tired. Critics argue, however, that later start times create problems for working parents and for after-school activities.", qs: [
                    ["Why do teenagers find it hard to sleep early?", ["Their body clocks change during adolescence.", "They have too much homework.", "They use their phones at night.", "Their schools start too late."], "“Teenagers’ body clocks shift during adolescence.”"],
                    ["What do critics say?", ["Later start times cause difficulties for parents and activities.", "Students become more tired.", "Attendance gets worse.", "Body clocks do not really change."], "“Later start times create problems for working parents and for after-school activities.”"],
                ] },
                { t: "Đọc hiểu lập luận", u: "/luyen-dich-cau-tieng-anh", p: "Although electric cars produce no exhaust emissions, their environmental impact depends heavily on how the electricity that charges them is generated. In countries that rely mainly on coal, the overall benefit is much smaller. Manufacturing batteries also requires large amounts of energy and raw materials, some of which are mined in difficult conditions.", qs: [
                    ["What does the benefit of electric cars depend on?", ["How the electricity is produced", "The size of the car", "How fast it is driven", "The price of petrol"], "“Depends heavily on how the electricity that charges them is generated.”"],
                    ["Which problem with batteries is mentioned?", ["Making them uses a lot of energy and materials.", "They are too heavy.", "They do not last long.", "They are hard to recycle."], "“Manufacturing batteries also requires large amounts of energy and raw materials.”"],
                ] },
            ],
            l: [
                ["Had I known about the traffic, I would have left earlier.", MEANT, ["Họ không biết đường tắc nên đã đi muộn.", "Họ biết đường tắc nên đã đi sớm.", "Ngày mai họ sẽ đi sớm hơn.", "Họ thích đi vào giờ đông xe."], "Đảo ngữ điều kiện loại 3: “Had I known…” = nếu tôi biết (thực tế đã không biết).", "Câu điều kiện loại 3", G + "cau-dieu-kien/cau-dieu-kien-loai-3"],
                ["I’m afraid that’s out of the question.", MEANT, ["Việc đó không thể được.", "Đó là một câu hỏi hay.", "Tôi sợ phải trả lời câu đó.", "Hãy hỏi lại sau nhé."], "Out of the question = hoàn toàn không thể.", "Thành ngữ thông dụng", "/1000-cau-tieng-anh-giao-tiep"],
                ["She’s been working flat out all week.", MEANT, ["Cô ấy làm việc cật lực cả tuần.", "Cô ấy được nghỉ cả tuần.", "Cô ấy làm việc ở nhà cả tuần.", "Cô ấy mới bắt đầu đi làm."], "Work flat out = làm việc hết sức, cật lực.", "Thành ngữ thông dụng", "/1000-cau-tieng-anh-giao-tiep"],
                ["You’d better hurry up, or you’ll miss the train.", MEANT, ["Khuyên nhanh lên kẻo lỡ tàu.", "Báo rằng đã lỡ tàu rồi.", "Báo rằng tàu đến muộn.", "Khuyên nên đi chuyến sau."], "You’d better + V: tốt hơn là nên…; or = nếu không thì.", "Nghe lời khuyên", "/luyen-nghe-tieng-anh"],
            ],
        },
        C1: {
            g: [
                ["Đảo ngữ", G + "nang-cao/dao-ngu", "Not only ___ late, but he also forgot the documents.", ["did he arrive", "he arrived", "he did arrive", "arrived he"], "Sau “Not only” đầu câu phải đảo trợ động từ."],
                ["Thức giả định", G + "nang-cao/thuc-gia-dinh", "It’s high time we ___ a decision.", ["made", "make", "will make", "have made"], "It’s high time + S + quá khứ đơn."],
                ["Mệnh đề phân từ", G + "nang-cao/menh-de-phan-tu", "___ the report twice, she realised several figures were wrong.", ["Having checked", "Checked", "Having been checked", "To check"], "Hành động xong trước, cùng chủ ngữ: Having + V3."],
                ["Đảo ngữ", G + "nang-cao/dao-ngu", "Hardly ___ arrived when it started to rain.", ["had we", "we had", "did we", "have we"], "Hardly + had + S + V3 + when…"],
                ["Đảo ngữ câu điều kiện", G + "nang-cao/dao-ngu", "Should you need any help, ___ hesitate to call me.", ["don’t", "not", "won’t", "didn’t"], "Should you… = If you should…; vế sau là câu mệnh lệnh: don’t hesitate."],
                ["Thức giả định", G + "nang-cao/thuc-gia-dinh", "It is essential that every student ___ on time.", ["be", "is being", "will be", "was"], "It is essential that + S + V nguyên mẫu (be)."],
                ["Mệnh đề quan hệ", G + "menh-de-va-cau-phuc/menh-de-quan-he", "The committee, most of ___ members were absent, postponed the vote.", ["whose", "whom", "which", "who"], "Most of whose + danh từ: phần lớn thành viên của ủy ban."],
                ["Đảo ngữ câu điều kiện", G + "cau-dieu-kien/cau-dieu-kien-loai-3", "Had it not been for your help, I ___ finished on time.", ["wouldn’t have", "won’t have", "didn’t", "hadn’t"], "Đảo ngữ loại 3: Had it not been for…, would(n’t) have V3."],
                ["Đảo ngữ", G + "nang-cao/dao-ngu", "Little ___ that he was being watched.", ["did he know", "he knew", "he did know", "knew he"], "Little đầu câu mang nghĩa phủ định, phải đảo: did he know."],
                ["Would rather", G + "dang-cua-dong-tu/cau-truc-prefer-would-rather", "I’d rather you ___ smoke in here.", ["didn’t", "don’t", "won’t", "not"], "Would rather + S + quá khứ đơn (nói về hiện tại)."],
                ["Đảo ngữ", G + "nang-cao/dao-ngu", "No sooner had she left ___ the phone rang.", ["than", "when", "then", "that"], "No sooner… than…"],
                ["Although, despite", G + "phan-biet/although-despite-in-spite-of", "___ his lack of experience, he was offered the job.", ["Despite", "Although", "Even though", "However"], "Trước cụm danh từ (his lack of experience) dùng despite."],
            ],
            v: [
                ["Kết hợp từ", "/hoc-tu-vung-tieng-anh", "The new policy has ___ widespread criticism.", ["drawn", "pulled", "caught", "taken"], "Collocation: draw criticism (hứng chịu chỉ trích)."],
                ["Từ vựng học thuật", "/hoc-tu-vung-tieng-anh", "Her answer was rather ___; nobody was sure what she actually meant.", ["ambiguous", "explicit", "concise", "coherent"], "Ambiguous: mơ hồ, có thể hiểu nhiều cách."],
                ["Từ vựng học thuật", "/hoc-tu-vung-tieng-anh", "The evidence is far from ___; more research is needed.", ["conclusive", "inclusive", "exclusive", "elusive"], "Conclusive: mang tính kết luận, thuyết phục."],
                ["Thành ngữ", "/hoc-tu-vung-tieng-anh", "Her speech really struck a ___ with the audience.", ["chord", "note", "tone", "bell"], "Strike a chord with somebody: chạm tới cảm xúc của ai."],
                ["Thành ngữ", "/hoc-tu-vung-tieng-anh", "After years of losses, the company is now on the ___ of bankruptcy.", ["verge", "border", "rim", "side"], "On the verge of: bên bờ, sắp sửa."],
                ["Kết hợp từ", "/hoc-tu-vung-tieng-anh", "He tends to ___ the truth when it suits him.", ["bend", "fold", "curve", "tilt"], "Bend the truth: bóp méo sự thật."],
                ["Kết hợp từ", "/hoc-tu-vung-tieng-anh", "We need to ___ the root causes of the problem, not just the symptoms.", ["address", "speak", "tell", "say"], "Address a problem: giải quyết vấn đề."],
            ],
            r: [
                { t: "Đọc hiểu lập luận", u: "/luyen-dich-cau-tieng-anh", p: "While automation is frequently portrayed as a threat to employment, historical evidence suggests a more nuanced picture. Technologies tend to eliminate specific tasks rather than entire occupations, and the productivity gains they bring often create demand for new kinds of work. The transition, however, is rarely painless: workers whose skills become obsolete may face long periods of lower income before they adapt.", qs: [
                    ["What is the writer’s main point?", ["Automation changes work in complex ways rather than simply destroying jobs.", "Automation will destroy most jobs.", "Technology has no effect on employment.", "Workers always adapt quickly to new technology."], "“Historical evidence suggests a more nuanced picture…”"],
                    ["Which statement would the writer agree with?", ["Some workers may earn less for a long time.", "Whole occupations usually disappear.", "Automation reduces productivity.", "The transition is usually painless."], "“Workers… may face long periods of lower income before they adapt.”"],
                ] },
                { t: "Đọc hiểu lập luận", u: "/luyen-dich-cau-tieng-anh", p: "The notion that multitasking boosts productivity has been steadily undermined by cognitive research. What appears to be simultaneous attention is, in most cases, rapid switching between tasks, and each switch carries a small cost in time and accuracy. Over a working day, these costs accumulate, which may explain why habitual multitaskers often perform worse on tests of focus than those who tend to work on one thing at a time.", qs: [
                    ["According to the text, what usually happens when people “multitask”?", ["They switch quickly between tasks.", "They truly focus on two tasks at once.", "They work faster and more accurately.", "They avoid difficult tasks."], "“What appears to be simultaneous attention is… rapid switching between tasks.”"],
                    ["In the text, “undermined” is closest in meaning to…", ["weakened", "supported", "proved", "explained"], "Undermine = làm suy yếu: nghiên cứu ngày càng bác bỏ quan niệm này."],
                ] },
                { t: "Đọc hiểu lập luận", u: "/luyen-dich-cau-tieng-anh", p: "Museums have traditionally presented themselves as neutral guardians of culture, yet the question of how many of their objects were acquired has become increasingly difficult to ignore. A growing number of institutions now publish detailed records of where their objects came from, and some have returned items to their countries of origin. Supporters see this as long-overdue justice; sceptics worry that it may empty collections and limit public access to world heritage.", qs: [
                    ["What change does the text describe?", ["Museums are examining and sharing where their objects came from.", "Museums are buying more objects.", "Museums are closing to the public.", "Museums are becoming more neutral."], "“Institutions now publish detailed records of where their objects came from.”"],
                    ["What are the sceptics worried about?", ["Collections becoming smaller and less accessible", "Museums making too much money", "Records being inaccurate", "Objects being damaged on the way"], "“It may empty collections and limit public access.”"],
                ] },
            ],
            l: [
                ["I couldn’t have put it better myself.", MEANT, ["Tôi hoàn toàn đồng ý với bạn.", "Tôi không làm được việc đó.", "Lẽ ra tôi nên nói khác đi.", "Tôi chưa hiểu ý bạn."], "“I couldn’t have put it better myself” = bạn nói quá chuẩn, tôi đồng ý hoàn toàn.", "Thành ngữ thông dụng", "/1000-cau-tieng-anh-giao-tiep"],
                ["Let’s not jump to conclusions until we have all the facts.", MEANT, ["Đừng vội kết luận khi chưa đủ thông tin.", "Hãy kết luận ngay cho nhanh.", "Chúng ta đã có đủ thông tin rồi.", "Hãy bỏ qua chuyện này."], "Jump to conclusions = vội vàng kết luận.", "Thành ngữ thông dụng", "/1000-cau-tieng-anh-giao-tiep"],
                ["I’m in two minds about accepting the offer.", MEANT, ["Họ còn đang phân vân.", "Họ đã nhận lời.", "Họ đã từ chối.", "Họ rất hào hứng nhận lời."], "Be in two minds about something = còn lưỡng lự.", "Thành ngữ thông dụng", "/1000-cau-tieng-anh-giao-tiep"],
                ["That’s easier said than done.", MEANT, ["Nói thì dễ, làm mới khó.", "Việc đó rất dễ làm.", "Việc đó đã làm xong rồi.", "Nên nói ít, làm nhiều."], "Easier said than done = nói dễ hơn làm.", "Thành ngữ thông dụng", "/1000-cau-tieng-anh-giao-tiep"],
            ],
        },
    }/*END*/;
    const BANK = [];
    for (const [lv, d] of Object.entries(DATA)) {
        d.g.forEach(([t, u, q, a, x]) => BANK.push({ lv, s: 'grammar', t, u, q, a, x }));
        d.v.forEach(([t, u, q, a, x]) => BANK.push({ lv, s: 'vocab', t, u, q, a, x }));
        d.r.forEach((r, pi) => r.qs.forEach(([q, a, x]) => BANK.push({ lv, s: 'reading', t: r.t, u: r.u, p: r.p, pid: lv + '-p' + pi, q, a, x })));
        d.l.forEach(([say, q, a, x, t, u]) => BANK.push({ lv, s: 'listening', say, q, a, x, t, u }));
    }
    BANK.forEach((b) => { b.id = b.lv + '|' + (b.say || b.q); });
    const NEXT = {
        'Pre-A1': [['Học cho người mất gốc', '/hoc-tieng-anh-cho-nguoi-mat-goc'], ['Lộ trình từ số 0', '/lo-trinh-hoc-tieng-anh-tu-con-so-0'], ['Ngữ pháp nền tảng', G + 'nen-tang']],
        A1: [['Lộ trình từ số 0', '/lo-trinh-hoc-tieng-anh-tu-con-so-0'], ['Các thì cơ bản', G + 'cac-thi'], ['1000 từ vựng thông dụng', '/1000-tu-vung-tieng-anh-thong-dung']],
        A2: [['Các thì tiếng Anh', G + 'cac-thi'], ['Luyện dịch câu', '/luyen-dich-cau-tieng-anh'], ['1000 câu giao tiếp', '/1000-cau-tieng-anh-giao-tiep']],
        B1: [['Câu điều kiện', G + 'cau-dieu-kien'], ['Câu bị động', G + 'cau-bi-dong'], ['Luyện nghe', '/luyen-nghe-tieng-anh']],
        B2: [['Mệnh đề và câu phức', G + 'menh-de-va-cau-phuc'], ['Ngữ pháp nâng cao', G + 'nang-cao'], ['Từ vựng theo chủ đề', '/tu-vung']],
        C1: [['Ngữ pháp nâng cao', G + 'nang-cao'], ['Từ vựng chuyên ngành', '/tu-vung'], ['Luyện dịch câu khó', '/luyen-dich-cau-tieng-anh']],
    };

    const speech = () => window.mceSpeech;
    const canListen = () => !!speech()?.supported;
    const el = (tag, props = {}, kids = []) => {
        const { ariaLabel, role, ...rest } = props;
        const n = Object.assign(document.createElement(tag), rest);
        if (ariaLabel) n.setAttribute('aria-label', ariaLabel);
        if (role) n.setAttribute('role', role);
        for (const k of [].concat(kids)) if (k != null) n.append(k);
        return n;
    };
    const shuffle = (arr) => {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
    };
    const read = () => { try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch { return null; } };
    const write = (v) => { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch { /* bộ nhớ đầy hoặc bị chặn */ } };

    let state = null;

    const showLast = () => {
        const last = read();
        const box = document.querySelector('[data-dx-last]');
        if (!box || !last?.level) return;
        const d = new Date(last.at);
        box.textContent = `Lần trước: ${last.level} · ${LEVEL_NAMES[last.level] || ''} (${d.toLocaleDateString('vi-VN')})`;
        box.hidden = false;
        startBtn.textContent = '▶ Làm lại bài kiểm tra';
    };

    const SEEN = STORE + '.seen';
    const seenIds = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN) || '[]')); } catch { return new Set(); } };
    const remember = (ids) => {
        const all = [...seenIds(), ...ids].filter((v, i, arr) => arr.lastIndexOf(v) === i).slice(-200);
        try { localStorage.setItem(SEEN, JSON.stringify(all)); } catch { /* bị chặn */ }
    };
    // Rút n câu, ưu tiên câu chưa gặp ở các lần làm trước.
    const pick = (pool, n, seen) => [...shuffle(pool.filter((b) => !seen.has(b.id))), ...shuffle(pool.filter((b) => seen.has(b.id)))].slice(0, n);
    const stageItems = (lv) => {
        const seen = seenIds();
        const of = (s) => BANK.filter((b) => b.lv === lv && b.s === s);
        const listen = canListen() ? pick(of('listening'), 1, seen) : [];
        const items = [...pick(of('grammar'), listen.length ? 3 : 4, seen), ...pick(of('vocab'), 2, seen), ...listen];
        // Một đoạn đọc (2 câu liền nhau), ưu tiên đoạn chưa gặp.
        const reading = of('reading');
        const pids = [...new Set(reading.map((b) => b.pid))];
        const fresh = shuffle(pids.filter((pid) => reading.some((b) => b.pid === pid && !seen.has(b.id))));
        const pid = fresh[0] || shuffle(pids)[0];
        const mixed = shuffle(items);
        mixed.splice(Math.floor(Math.random() * (mixed.length + 1)), 0, ...reading.filter((b) => b.pid === pid));
        return mixed.map((b) => ({ ...b, opts: shuffle(b.a) }));
    };

    const start = () => {
        state = { stage: 0, items: stageItems(LEVELS[0]), i: 0, answers: [], stageScores: [] };
        app.hidden = false;
        app.closest('.library-content')?.classList.add('dx-running');
        renderQuestion();
        app.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const stepper = () => el('ol', { className: 'dx-steps', ariaLabel: 'Các chặng' }, LEVELS.map((lv, i) => {
        const done = state.stageScores[i];
        const cls = i === state.stage && !state.done ? 'is-current' : done ? (done.passed ? 'is-pass' : 'is-fail') : '';
        return el('li', { className: cls, textContent: lv });
    }));

    const renderQuestion = () => {
        const item = state.items[state.i];
        const total = state.items.length;
        app.replaceChildren();
        const head = el('div', { className: 'dx-head' }, [
            stepper(),
            el('p', { className: 'dx-count' }, [el('strong', { textContent: `Chặng ${LEVELS[state.stage]}` }), ` · Câu ${state.i + 1}/${total}`]),
        ]);
        const bar = el('div', { className: 'dx-bar' }, el('span', { style: `width:${(state.i / total) * 100}%` }));
        const card = el('div', { className: 'dx-card' });
        card.append(el('p', { className: `dx-skill is-${item.s}`, textContent: SKILLS[item.s] }));
        if (item.p) card.append(el('blockquote', { className: 'dx-passage', lang: 'en', textContent: item.p }));
        if (item.say) {
            const play = el('button', { type: 'button', className: 'dx-play', textContent: '🔊 Nghe câu' });
            const slow = el('button', { type: 'button', className: 'dx-play is-slow', textContent: '🐢 Nghe chậm' });
            const say = (rate, btn) => {
                btn.classList.add('is-speaking');
                speech()?.speak(item.say, { rate, onend: () => btn.classList.remove('is-speaking') });
            };
            play.addEventListener('pointerdown', () => speech()?.prepare?.(item.say), { passive: true });
            play.addEventListener('click', () => say(0.9, play));
            slow.addEventListener('click', () => say(0.65, slow));
            card.append(el('div', { className: 'dx-audio' }, [play, slow]));
        }
        card.append(el('p', { className: 'dx-q', lang: item.say ? 'vi' : 'en', textContent: item.q }));
        const list = el('div', { className: 'dx-opts', role: 'group', ariaLabel: 'Đáp án' });
        item.opts.forEach((opt, k) => {
            const b = el('button', { type: 'button', className: 'dx-opt' }, [el('span', { className: 'dx-key', textContent: 'ABCD'[k] }), el('span', { textContent: opt })]);
            if (!/[à-ỹđ]/i.test(opt)) b.lang = 'en';
            b.addEventListener('click', () => answer(opt, b));
            list.append(b);
        });
        card.append(list);
        const skip = el('button', { type: 'button', className: 'dx-skip', textContent: 'Mình chưa biết câu này →' });
        skip.addEventListener('click', () => answer(null, skip));
        card.append(skip);
        app.append(head, bar, card);
        if (item.say) setTimeout(() => card.querySelector('.dx-play')?.click(), 250);
        list.querySelector('button')?.focus({ preventScroll: true });
    };

    const answer = (opt, btn) => {
        if (app.querySelector('.dx-opts.is-locked')) return;
        app.querySelector('.dx-opts')?.classList.add('is-locked');
        btn.classList.add('is-chosen');
        speech()?.stop?.();
        const item = state.items[state.i];
        state.answers.push({ item, chosen: opt, ok: opt === item.a[0], stage: state.stage });
        setTimeout(next, 280);
    };

    const next = () => {
        state.i++;
        if (state.i < state.items.length) return renderQuestion();
        const mine = state.answers.filter((a) => a.stage === state.stage);
        const score = mine.filter((a) => a.ok).length;
        const passed = score / mine.length >= PASS;
        state.stageScores[state.stage] = { score, total: mine.length, passed };
        if (passed && state.stage < LEVELS.length - 1) {
            state.stage++;
            state.items = stageItems(LEVELS[state.stage]);
            state.i = 0;
            return renderStageDone(score, mine.length);
        }
        renderResult();
    };

    const renderStageDone = (score, total) => {
        app.replaceChildren(
            el('div', { className: 'dx-head' }, stepper()),
            el('div', { className: 'dx-card dx-pass' }, [
                el('p', { className: 'dx-pass-big', textContent: `✅ Qua chặng ${LEVELS[state.stage - 1]}: ${score}/${total}` }),
                el('p', { textContent: `Tiếp theo là chặng ${LEVELS[state.stage]}, khó hơn một chút.` }),
                (() => { const b = el('button', { type: 'button', className: 'dx-start-btn', textContent: `Làm chặng ${LEVELS[state.stage]} →` }); b.addEventListener('click', renderQuestion); return b; })(),
                (() => { const b = el('button', { type: 'button', className: 'dx-skip', textContent: 'Dừng ở đây và xem kết quả' }); b.addEventListener('click', renderResult); return b; })(),
            ]),
        );
        app.querySelector('.dx-start-btn')?.focus({ preventScroll: true });
    };

    const computeLevel = () => {
        let level = 'Pre-A1';
        state.stageScores.forEach((s, i) => { if (s?.passed) level = LEVELS[i]; });
        // Đang ở chặng cao hơn nhưng chưa đạt: "đang tiến tới".
        const last = state.stageScores[state.stageScores.length - 1];
        const lastIdx = state.stageScores.length - 1;
        const towards = last && !last.passed && last.score / last.total >= 0.5 ? LEVELS[lastIdx] : null;
        return { level, towards };
    };

    const saveToProfile = async (level, note) => {
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content;
        if (!csrf) {
            note.replaceChildren('Kết quả đã lưu trên trình duyệt này. ', el('a', { href: '/login?next=' + encodeURIComponent('/kiem-tra-trinh-do-tieng-anh'), className: 'bold', textContent: 'Đăng nhập' }), ' để lưu vào hồ sơ học.');
            return;
        }
        note.textContent = 'Đang lưu vào hồ sơ…';
        try {
            const r = await fetch('/api/v1/profile/level', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify({ level }) });
            if (!r.ok) throw new Error(String(r.status));
            note.replaceChildren('✔ Đã lưu cấp độ vào hồ sơ. ', el('a', {
                href: '/tai-khoan/hoc-tu-moi', className: 'bold', textContent: 'Học từ mới theo chủ đề ' + level,
            }));
        } catch {
            note.textContent = 'Chưa lưu được vào hồ sơ, kết quả vẫn lưu trên trình duyệt này.';
        }
    };

    const renderResult = () => {
        state.done = true;
        const { level, towards } = computeLevel();
        const answers = state.answers;
        write({ level, at: Date.now() });
        remember(answers.map((x) => x.item.id));

        const skillRows = Object.entries(SKILLS).map(([key, label]) => {
            const mine = answers.filter((a) => a.item.s === key);
            if (!mine.length) return null;
            const ok = mine.filter((a) => a.ok).length;
            const pct = Math.round((ok / mine.length) * 100);
            const tone = pct >= 75 ? 'is-good' : pct >= 50 ? 'is-mid' : 'is-low';
            return el('li', { className: tone }, [
                el('span', { className: 'dx-skill-name', textContent: label }),
                el('span', { className: 'dx-meter' }, el('span', { style: `width:${Math.max(pct, 4)}%` })),
                el('span', { className: 'dx-skill-score', textContent: `${ok}/${mine.length}` }),
            ]);
        }).filter(Boolean);
        const ranked = skillRows.length ? Object.keys(SKILLS).map((k) => {
            const m = answers.filter((a) => a.item.s === k); return m.length ? [k, m.filter((a) => a.ok).length / m.length] : null;
        }).filter(Boolean).sort((a, b) => b[1] - a[1]) : [];

        const weak = new Map();
        answers.filter((a) => !a.ok).forEach((a) => { if (!weak.has(a.item.t)) weak.set(a.item.t, a.item.u); });

        const resultCard = el('div', { className: 'dx-result' }, [
            el('div', { className: 'dx-level' }, [
                el('span', { className: 'dx-level-badge', textContent: level }),
                el('div', {}, [
                    el('p', { className: 'dx-eyebrow', textContent: 'Trình độ ước tính' }),
                    el('p', { className: 'dx-level-name', textContent: LEVEL_NAMES[level] }),
                    el('p', { className: 'dx-level-sub', textContent: towards ? `Bạn đang tiến gần tới ${towards}: làm đúng ${state.stageScores.at(-1).score}/${state.stageScores.at(-1).total} câu ở chặng này.` : `Làm ${answers.length} câu, đúng ${answers.filter((a) => a.ok).length}.` }),
                ]),
            ]),
            (() => { const n = el('p', { className: 'dx-save' }); n.setAttribute('aria-live', 'polite'); return n; })(),
        ]);

        const blocks = [resultCard];
        blocks.push(el('section', { className: 'dx-block' }, [
            el('p', { className: 'dx-title', textContent: 'Điểm theo kỹ năng' }),
            el('ul', { className: 'dx-skills' }, skillRows),
            ranked.length > 1 && ranked[0][1] > ranked.at(-1)[1] ? el('p', { className: 'subtle', textContent: `Mạnh nhất: ${SKILLS[ranked[0][0]]}. Cần luyện thêm: ${SKILLS[ranked.at(-1)[0]]}.` }) : null,
        ]));
        if (weak.size) {
            blocks.push(el('section', { className: 'dx-block' }, [
                el('p', { className: 'dx-title', textContent: 'Chủ điểm nên ôn' }),
                el('ul', { className: 'dx-weak' }, [...weak].map(([t, u]) => el('li', {}, el('a', { href: u, textContent: t + ' →' })))),
            ]));
        }
        blocks.push(el('section', { className: 'dx-block' }, [
            el('p', { className: 'dx-title', textContent: 'Nên học gì tiếp theo' }),
            el('ul', { className: 'dx-next' }, NEXT[level].map(([t, u]) => el('li', {}, el('a', { href: u, textContent: t })))),
        ]));
        const wrong = answers.filter((a) => !a.ok);
        if (wrong.length) {
            const det = el('details', { className: 'dx-review' }, el('summary', { className: 'bold', textContent: `Xem lời giải ${wrong.length} câu chưa đúng` }));
            const ol = el('ol');
            wrong.forEach(({ item, chosen }) => ol.append(el('li', {}, [
                item.say ? el('p', { lang: 'en', className: 'dx-r-say', textContent: '🔊 “' + item.say + '”' }) : null,
                el('p', { lang: item.say ? 'vi' : 'en', className: 'bold', textContent: item.q }),
                el('p', { className: 'dx-r-line' }, [el('span', { className: 'dx-r-bad', textContent: chosen ? 'Bạn chọn: ' + chosen : 'Bạn bỏ qua' }), el('span', { className: 'dx-r-good', textContent: 'Đáp án: ' + item.a[0] })]),
                el('p', { className: 'subtle', textContent: item.x }),
            ])));
            det.append(ol);
            blocks.push(det);
        }
        const again = el('button', { type: 'button', className: 'dx-skip', textContent: '↻ Làm lại từ đầu' });
        again.addEventListener('click', start);
        blocks.push(el('p', { className: 'dx-again' }, again));

        app.replaceChildren(el('div', { className: 'dx-head' }, stepper()), ...blocks);
        app.scrollIntoView({ behavior: 'smooth', block: 'start' });
        saveToProfile(level, resultCard.querySelector('.dx-save'));
        showLast();
    };

    startBtn.addEventListener('click', start);
    if (location.hash === '#lam-bai') start();
    showLast();
})();
