-- =========================================================
-- seed.sql
-- Demo data (the same users, dogs and requests as in Part B).
-- Passwords are stored as bcrypt hashes. The demo passwords
-- themselves appear only in README.md, for testing the site.
-- Dates are relative to today, so the data always looks fresh.
-- =========================================================

USE pawhome;

INSERT INTO users (id, user_type, full_name, email, phone, city, password_hash, publisher_kind, home_type, has_kids, has_dogs, hours_away) VALUES
(1, 'publisher', 'עמותת חבר על ארבע', 'friends4@pawhome.co.il', '0521234567', 'באר שבע', '$2a$10$qrVfiTo2f3RrNqfz5vfjs.Y8yhb.pGxK1ujjbv.Xi1aLwNbYUEaNC', 'org', NULL, NULL, NULL, NULL),
(2, 'publisher', 'כלבי הנגב', 'negev@pawhome.co.il', '0532345678', 'אופקים', '$2a$10$Q.grfA/8HbBz9vFEOUnqVOlAzpGdhcNIIwgA0sd1svjlBwc1hz56O', 'org', NULL, NULL, NULL, NULL),
(3, 'publisher', 'דנה לוי', 'dana.levi@pawhome.co.il', '0544567890', 'תל אביב', '$2a$10$JxyPRrKKUR.8Ho4kPQt1IeQaSBzhxMFDqFpEXxulmHPs1eFhohTUu', 'private', NULL, NULL, NULL, NULL),
(4, 'adopter', 'יעל כהן', 'adopter@pawhome.co.il', '0501112233', 'באר שבע', '$2a$10$.uc9m6jLBmOhYxfze0gOi.R3Z.VJ5gfHwhlQFcHZT5YjgrpCh3bsG', NULL, 'apartment', FALSE, FALSE, '4to8'),
(5, 'adopter', 'דני כץ', 'dani.katz@pawhome.co.il', '0522223344', 'עומר', '$2a$10$/N5gFw0SOg3wMFHKggXk2.w4jvHO0wepV.HyMqj7ORKlquxKKOC2.', NULL, 'house', TRUE, FALSE, 'upTo4'),
(6, 'adopter', 'מאיה לוי', 'maya.levi@pawhome.co.il', '0533334455', 'אופקים', '$2a$10$fhFVayAxYt3fSSlaB5pQZuAwVjpmqlxksh9f3y.MFH0WiYA4prmNm', NULL, 'house', TRUE, TRUE, 'over8'),
(7, 'adopter', 'רוני אלון', 'roni.alon@pawhome.co.il', '0544445566', 'תל אביב', '$2a$10$OR8oLD1tLc92KGeK1KC.dOLqIapzRvZ9xO7NSI9D.YuI3AgTWtE3u', NULL, 'apartment', FALSE, FALSE, '4to8'),
(8, 'adopter', 'עומר ברק', 'omer.barak@pawhome.co.il', '0555556677', 'חיפה', '$2a$10$MDyG8N.PjPP7lDT66T5YweIZObWvl.MhEEdB74ll7hkTy.cjK024C', NULL, 'apartment', TRUE, FALSE, 'upTo4');

INSERT INTO dogs (id, publisher_id, name, image_path, age, gender, size, breed, city, energy, good_with_kids, good_with_dogs, needs_yard, description, status, created_at) VALUES
(1, 1, 'לולה', 'images/dogs/lola.jpg', 2, 'female', 'medium', 'מעורבת לברדור', 'באר שבע', 'medium', TRUE, TRUE, FALSE, 'לולה נמצאה ליד מתנ"ס בשכונה ד'' לפני כחצי שנה. היא חברותית, אוהבת ילדים ומסתדרת היטב בטיולים ברצועה. מחוסנת ומעוקרת.', 'available', NOW() - INTERVAL 64 DAY),
(2, 1, 'מקס', 'images/dogs/max.jpg', 5, 'male', 'large', 'לברדור', 'עומר', 'low', TRUE, TRUE, FALSE, 'מקס הוא לברדור רגוע ומתוק שאוהב לישון ליד הדלת ולחכות לבני הבית. מתאים גם לדירה, כל עוד יש לו שני טיולים ביום.', 'available', NOW() - INTERVAL 40 DAY),
(3, 2, 'רקס', 'images/dogs/rex.jpg', 4, 'male', 'large', 'מעורב רועים', 'אופקים', 'high', TRUE, FALSE, TRUE, 'רקס חכם, נאמן ומלא אנרגיה. הוא צריך חצר ומשפחה שאוהבת ריצות וטיולים ארוכים. מעדיף להיות הכלב היחיד בבית.', 'available', NOW() - INTERVAL 90 DAY),
(4, 3, 'פתית', 'images/dogs/ptit.jpg', 1, 'male', 'small', 'מעורב טרייר', 'תל אביב', 'medium', TRUE, TRUE, FALSE, 'פתית הוא כלב קטן עם חיוך גדול. הוא אוהב אנשים, כלבים וכל מי שמוכן לזרוק לו כדור.', 'available', NOW() - INTERVAL 12 DAY),
(5, 2, 'ארצ''י', 'images/dogs/archie.jpg', 3, 'male', 'medium', 'מעורב', 'ירושלים', 'medium', TRUE, TRUE, FALSE, 'ארצ''י סקרן ושמח, אוהב שלג, ים ובעיקר ליטופים. הולך יפה ברצועה ויודע את הפקודות הבסיסיות.', 'available', NOW() - INTERVAL 33 DAY),
(6, 2, 'בל', 'images/dogs/bell.jpg', 6, 'female', 'medium', 'מעורבת', 'חיפה', 'low', TRUE, TRUE, FALSE, 'בל רגועה ועדינה, מחפשת בית שקט עם ספה טובה. היא נמצאת אצלנו הכי הרבה זמן ומחכה למשפחה.', 'available', NOW() - INTERVAL 120 DAY),
(7, 1, 'ג''ינג''י', 'images/dogs/ginger.jpg', 2, 'male', 'medium', 'מעורב', 'אשדוד', 'high', TRUE, TRUE, TRUE, 'ג''ינג''י אוהב לחפור בחול ולרוץ על החוף. מתאים למשפחה פעילה עם חצר.', 'inProcess', NOW() - INTERVAL 21 DAY),
(8, 1, 'גלקסי', 'images/dogs/galaxy.jpg', 2, 'female', 'medium', 'מעורבת פיטבול', 'באר שבע', 'medium', FALSE, TRUE, FALSE, 'גלקסי נאמנה ומחוברת מאוד לאנשים שלה. מתאימה לבית בלי ילדים קטנים.', 'available', NOW() - INTERVAL 55 DAY),
(9, 3, 'טופי', 'images/dogs/toffee.jpg', 8, 'female', 'small', 'שיצו', 'ראשון לציון', 'low', TRUE, TRUE, FALSE, 'טופי היא גברת קטנה ורגועה שאוהבת ליטופים וטיולים קצרים. מתאימה מאוד לדירה.', 'available', NOW() - INTERVAL 80 DAY),
(10, 3, 'ג''ורג''', 'images/dogs/george.jpg', 1, 'male', 'small', 'קוקאפו', 'תל אביב', 'high', TRUE, TRUE, FALSE, 'ג''ורג'' צעיר, שובב ומתולתל. לומד מהר ואוהב משחקי חשיבה.', 'available', NOW() - INTERVAL 6 DAY),
(11, 1, 'סנדי', 'images/dogs/sandy.jpg', 4, 'female', 'large', 'לברדור', 'מיתר', 'medium', TRUE, TRUE, FALSE, 'סנדי אוהבת טיולים בטבע ומים. היא כלבה מחונכת שמתאימה למשפחה עם ילדים.', 'available', NOW() - INTERVAL 47 DAY),
(12, 2, 'באדי', 'images/dogs/buddy.jpg', 0, 'male', 'medium', 'מעורב לברדור', 'להבים', 'high', TRUE, TRUE, FALSE, 'באדי הוא גור בן ארבעה חודשים, מחוסן ומוכן לבית חדש. הוא צריך משפחה עם זמן ללמד אותו.', 'available', NOW() - INTERVAL 3 DAY),
(13, 3, 'בלאקי', 'images/dogs/blacky.jpg', 7, 'male', 'large', 'לברדור', 'ראשון לציון', 'low', TRUE, TRUE, FALSE, 'בלאקי מצא בית חם. תודה לכל מי שפנה!', 'closed', NOW() - INTERVAL 150 DAY),
(14, 1, 'ג''ואי', 'images/dogs/joey.jpg', 5, 'male', 'medium', 'ביגל', 'באר שבע', 'high', TRUE, TRUE, FALSE, 'ג''ואי הוא ביגל עם אף מצוין וסקרנות אינסופית. צריך הרבה טיולים ותשומת לב.', 'available', NOW() - INTERVAL 28 DAY),
(15, 1, 'פיפ', 'images/dogs/pip.jpg', 3, 'female', 'small', 'ג''ק ראסל', 'עומר', 'high', FALSE, TRUE, TRUE, 'פיפ קטנה אבל עם מנוע גדול. היא צריכה חצר ומשפחה פעילה בלי ילדים קטנים.', 'available', NOW() - INTERVAL 17 DAY),
(16, 2, 'שלגי', 'images/dogs/snowy.jpg', 9, 'female', 'small', 'מלטז', 'ירושלים', 'low', TRUE, TRUE, FALSE, 'שלגי מבוגרת, שקטה ומלאת אהבה. מחפשת בית רגוע לשנים הבאות.', 'available', NOW() - INTERVAL 110 DAY),
(17, 2, 'לונה', 'images/dogs/luna.jpg', 2, 'female', 'large', 'מעורבת האסקי', 'חיפה', 'high', TRUE, TRUE, TRUE, 'לונה יפהפייה ואנרגטית. היא צריכה חצר גדולה והרבה פעילות יומית.', 'available', NOW() - INTERVAL 38 DAY),
(18, 3, 'דבש', 'images/dogs/honey.jpg', 0, 'female', 'medium', 'גולדן רטריבר', 'תל אביב', 'medium', TRUE, TRUE, FALSE, 'דבש היא גורה מתוקה ורגועה יחסית לגילה. מסתדרת עם כולם.', 'available', NOW() - INTERVAL 9 DAY),
(19, 2, 'צ''יף', 'images/dogs/chief.jpg', 6, 'male', 'large', 'רועה גרמני', 'אופקים', 'medium', TRUE, FALSE, TRUE, 'צ''יף שומר נאמן ומחונך היטב. מעדיף להיות הכלב היחיד בבית עם חצר.', 'available', NOW() - INTERVAL 75 DAY),
(20, 1, 'וופל', 'images/dogs/waffle.jpg', 4, 'male', 'small', 'תחש', 'אשדוד', 'medium', TRUE, TRUE, FALSE, 'וופל אומץ ונמצא בבית חדש ואוהב.', 'closed', NOW() - INTERVAL 70 DAY),
(21, 2, 'סקיי', 'images/dogs/sky.jpg', 0, 'female', 'medium', 'בורדר קולי', 'להבים', 'high', TRUE, TRUE, TRUE, 'סקיי גורה חכמה במיוחד שצריכה הרבה גירוי ופעילות. מתאימה למשפחה עם חצר.', 'available', NOW() - INTERVAL 5 DAY),
(22, 3, 'פיצי', 'images/dogs/pitzi.jpg', 3, 'male', 'small', 'צ''יוואווה', 'תל אביב', 'medium', FALSE, TRUE, FALSE, 'פיצי קטן ואמיץ. מתאים לבית בלי ילדים קטנים ועם הרבה תשומת לב.', 'available', NOW() - INTERVAL 25 DAY),
(23, 1, 'רוקי', 'images/dogs/rocky.jpg', 5, 'male', 'large', 'בוקסר', 'באר שבע', 'high', TRUE, FALSE, TRUE, 'רוקי אוהב לשחק ולהשתולל. צריך חצר ומעדיף להיות הכלב היחיד.', 'available', NOW() - INTERVAL 60 DAY),
(24, 3, 'בובה', 'images/dogs/buba.jpg', 4, 'female', 'small', 'פאג', 'ראשון לציון', 'low', TRUE, TRUE, FALSE, 'בובה מצחיקה, רגועה ואוהבת לנחור על הספה. מושלמת לדירה.', 'available', NOW() - INTERVAL 44 DAY),
(25, 1, 'נלה', 'images/dogs/nala.jpg', 3, 'female', 'medium', 'מעורבת אמסטף', 'באר שבע', 'medium', TRUE, FALSE, FALSE, 'נלה מתוקה ומחוברת לאנשים. מעדיפה להיות הכלבה היחידה בבית.', 'inProcess', NOW() - INTERVAL 36 DAY);

INSERT INTO adoption_requests (id, dog_id, dog_name, adopter_id, message, contact_time, status, created_at) VALUES
(1, 1, 'לולה', 5, 'יש לנו בית עם חצר בעומר ושני ילדים שמחכים לכלבה. נשמח להכיר את לולה.', 'evening', 'pending', NOW() - INTERVAL 4 DAY),
(2, 1, 'לולה', 8, 'אנחנו משפחה בחיפה, עובדים חלקית מהבית ומחפשים כלבה חברותית לילדים.', 'morning', 'pending', NOW() - INTERVAL 2 DAY),
(3, 3, 'רקס', 6, 'גדלנו עם כלבי רועים, יש לנו חצר גדולה באופקים ואנחנו אוהבים לרוץ.', 'afternoon', 'pending', NOW() - INTERVAL 6 DAY),
(4, 14, 'ג''ואי', 4, 'אני סטודנטית בבאר שבע, עובדת חלקית מהבית ואוהבת טיולים ארוכים בערב.', 'evening', 'pending', NOW() - INTERVAL 1 DAY),
(5, 20, 'וופל', 4, 'מחפשת כלב קטן לדירה, יש לי זמן וסבלנות ללמד אותו.', 'morning', 'adopted', NOW() - INTERVAL 30 DAY),
(6, 19, 'צ''יף', 4, 'אשמח להכיר את צ''יף, אני אוהבת כלבים גדולים.', 'afternoon', 'declined', NOW() - INTERVAL 20 DAY),
(7, 13, 'בלאקי', 7, 'מחפש כלב רגוע לדירה בתל אביב, עובד רוב הזמן מהבית.', 'evening', 'adopted', NOW() - INTERVAL 45 DAY),
(8, 23, 'רוקי', 5, 'יש לנו חצר גדולה ואנחנו משפחה פעילה מאוד. רוקי נראה מושלם בשבילנו.', 'evening', 'pending', NOW() - INTERVAL 3 DAY),
(9, 7, 'ג''ינג''י', 6, 'יש לנו חצר גדולה באופקים ואנחנו יוצאים לים כל שבוע. ג''ינג''י ירגיש אצלנו בבית.', 'afternoon', 'approved', NOW() - INTERVAL 8 DAY),
(10, 7, 'ג''ינג''י', 8, 'אנחנו משפחה פעילה בחיפה עם גינה משותפת גדולה, ונשמח להכיר את ג''ינג''י.', 'evening', 'pending', NOW() - INTERVAL 5 DAY),
(11, 25, 'נלה', 4, 'אני גרה לבד בדירה בבאר שבע, בלי כלבים נוספים, ויש לי זמן לטיולים ארוכים בערב.', 'evening', 'approved', NOW() - INTERVAL 7 DAY);
