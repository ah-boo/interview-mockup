-- 2026-12-09 "질문마다 페르소나" 설계로 이미 만든 표를 바꾼다. Oracle 19c.
-- tools/db/build-alter-20261209-question-persona.js 가 만든다. 손으로 고치지 않는다.
-- 한 번만 돌린다. 표를 만든 사용자(스키마)로 접속해 스크립트 전체를 실행한다(SQL Developer 는 F5).
-- 이미 있는 질문 줄은 묶음의 페르소나와 옮겨 적은 관계로 새 칸을 채운다. 묶음의 persona_id 칸은 마지막에 지운다(그 칸의 외래 키 · 인덱스도 함께 지워진다).
-- "면접위원 묶음은 고른 질문만" CHECK 는 예전에 "페르소나 적용하기"로 만든 줄이 있을 수 있어 NOVALIDATE 로 건다(이미 있는 줄은 보지 않고 새 줄부터 막는다).

SET SERVEROUTPUT ON

-- ===== 신입: new_grad_question =====
-- 1. 칸 더하기
ALTER TABLE new_grad_question ADD (persona_id VARCHAR2(20 CHAR), generated_question_set_id VARCHAR2(20 CHAR));

-- 2. 그 묶음에서 AI가 만든 줄: 만든 묶음 = 자기 묶음, 페르소나 = 묶음의 페르소나
UPDATE new_grad_question q SET q.generated_question_set_id = q.question_set_id,
  q.persona_id = (SELECT s.persona_id FROM new_grad_question_set s WHERE s.question_set_id = q.question_set_id)
 WHERE q.copied_from_question_id IS NULL;

-- 3. 옮겨 적은 줄: 바탕 줄의 값을 그대로(여러 번 옮겨 적었으면 채워질 때까지 되풀이)
DECLARE
  n PLS_INTEGER;
BEGIN
  LOOP
    UPDATE new_grad_question q SET (q.generated_question_set_id, q.persona_id) =
      (SELECT b.generated_question_set_id, b.persona_id FROM new_grad_question b WHERE b.question_id = q.copied_from_question_id)
     WHERE q.generated_question_set_id IS NULL AND q.copied_from_question_id IS NOT NULL
       AND EXISTS (SELECT 1 FROM new_grad_question b WHERE b.question_id = q.copied_from_question_id AND b.generated_question_set_id IS NOT NULL);
    n := SQL%ROWCOUNT;
    EXIT WHEN n = 0;
  END LOOP;
  SELECT COUNT(*) INTO n FROM new_grad_question WHERE generated_question_set_id IS NULL;
  DBMS_OUTPUT.PUT_LINE('new_grad_question: 만든 묶음을 채우지 못한 줄 ' || n || '개(0이어야 한다)');
  IF n > 0 THEN RAISE_APPLICATION_ERROR(-20001, 'new_grad_question: 만든 묶음을 채우지 못한 줄이 있습니다. 바탕 줄이 없는 옮겨 적은 줄을 확인하세요.'); END IF;
END;
/
COMMIT;

-- 4. 제약 · 인덱스
ALTER TABLE new_grad_question MODIFY (generated_question_set_id NOT NULL);
ALTER TABLE new_grad_question ADD CONSTRAINT new_grad_question_check_6 CHECK ((copied_from_question_id IS NULL AND generated_question_set_id = question_set_id) OR (copied_from_question_id IS NOT NULL AND generated_question_set_id <> question_set_id));
ALTER TABLE new_grad_question ADD CONSTRAINT new_grad_question_persona_id_foreign_key FOREIGN KEY (persona_id) REFERENCES persona(persona_id);
ALTER TABLE new_grad_question ADD CONSTRAINT new_grad_question_generated_question_set_id_foreign_key FOREIGN KEY (generated_question_set_id) REFERENCES new_grad_question_set(question_set_id);
CREATE INDEX new_grad_question_persona_id_index ON new_grad_question (persona_id);
CREATE INDEX new_grad_question_generated_question_set_id_index ON new_grad_question (generated_question_set_id);
ALTER TABLE new_grad_question_set ADD CONSTRAINT new_grad_question_set_check_17 CHECK (creator_kind = 'DEFAULT' OR regeneration_scope = 'SELECTED') ENABLE NOVALIDATE;

-- 5. 설명
COMMENT ON COLUMN new_grad_question.persona_id IS '이 줄을 만들 때 쓴 페르소나 → persona.persona_id. NULL = 페르소나 없이(기본 묶음의 줄, 페르소나 없이 다시 만든 줄). 옮겨 적은 줄은 바탕 줄의 값을 그대로 옮긴다. 질문과 함께 새로 나온 예상 꼬리 질문에도 같은 페르소나를 적는다 (결정, 2026-12-09 사용자 "권장안대로 수정해줘")';
COMMENT ON COLUMN new_grad_question.generated_question_set_id IS '이 줄을 AI가 실제로 만든 묶음 → new_grad_question_set.question_set_id. 이 묶음에서 만든 줄은 자기 묶음, 옮겨 적은 줄은 바탕 줄의 값을 그대로 옮긴다. 그 묶음이 면접위원 묶음이면 "다시 만든 줄"이고, 예상 꼬리 질문의 값이 위 질문과 다르면 꼬리 질문만 따로 다시 만든 것이다 (결정, 2026-12-09 사용자 "권장안대로 수정해줘")';
COMMENT ON COLUMN new_grad_question_set.regeneration_scope IS '만든 범위. ALL(전체. 처음 · 저녁 자동 생성도) · SELECTED(고른 질문만, ../20261201/ 3.26의 6번)';

-- 6. 묶음의 페르소나 칸 지우기(외래 키 · 인덱스도 함께 지워진다)
ALTER TABLE new_grad_question_set DROP COLUMN persona_id;

-- ===== 경력: experienced_question =====
-- 1. 칸 더하기
ALTER TABLE experienced_question ADD (persona_id VARCHAR2(20 CHAR), generated_question_set_id VARCHAR2(20 CHAR));

-- 2. 그 묶음에서 AI가 만든 줄: 만든 묶음 = 자기 묶음, 페르소나 = 묶음의 페르소나
UPDATE experienced_question q SET q.generated_question_set_id = q.question_set_id,
  q.persona_id = (SELECT s.persona_id FROM experienced_question_set s WHERE s.question_set_id = q.question_set_id)
 WHERE q.copied_from_question_id IS NULL;

-- 3. 옮겨 적은 줄: 바탕 줄의 값을 그대로(여러 번 옮겨 적었으면 채워질 때까지 되풀이)
DECLARE
  n PLS_INTEGER;
BEGIN
  LOOP
    UPDATE experienced_question q SET (q.generated_question_set_id, q.persona_id) =
      (SELECT b.generated_question_set_id, b.persona_id FROM experienced_question b WHERE b.question_id = q.copied_from_question_id)
     WHERE q.generated_question_set_id IS NULL AND q.copied_from_question_id IS NOT NULL
       AND EXISTS (SELECT 1 FROM experienced_question b WHERE b.question_id = q.copied_from_question_id AND b.generated_question_set_id IS NOT NULL);
    n := SQL%ROWCOUNT;
    EXIT WHEN n = 0;
  END LOOP;
  SELECT COUNT(*) INTO n FROM experienced_question WHERE generated_question_set_id IS NULL;
  DBMS_OUTPUT.PUT_LINE('experienced_question: 만든 묶음을 채우지 못한 줄 ' || n || '개(0이어야 한다)');
  IF n > 0 THEN RAISE_APPLICATION_ERROR(-20001, 'experienced_question: 만든 묶음을 채우지 못한 줄이 있습니다. 바탕 줄이 없는 옮겨 적은 줄을 확인하세요.'); END IF;
END;
/
COMMIT;

-- 4. 제약 · 인덱스
ALTER TABLE experienced_question MODIFY (generated_question_set_id NOT NULL);
ALTER TABLE experienced_question ADD CONSTRAINT exp_question_check_6 CHECK ((copied_from_question_id IS NULL AND generated_question_set_id = question_set_id) OR (copied_from_question_id IS NOT NULL AND generated_question_set_id <> question_set_id));
ALTER TABLE experienced_question ADD CONSTRAINT exp_question_persona_id_foreign_key FOREIGN KEY (persona_id) REFERENCES persona(persona_id);
ALTER TABLE experienced_question ADD CONSTRAINT exp_question_generated_question_set_id_foreign_key FOREIGN KEY (generated_question_set_id) REFERENCES experienced_question_set(question_set_id);
CREATE INDEX exp_question_persona_id_index ON experienced_question (persona_id);
CREATE INDEX exp_question_generated_question_set_id_index ON experienced_question (generated_question_set_id);
ALTER TABLE experienced_question_set ADD CONSTRAINT exp_question_set_check_14 CHECK (creator_kind = 'DEFAULT' OR regeneration_scope = 'SELECTED') ENABLE NOVALIDATE;

-- 5. 설명
COMMENT ON COLUMN experienced_question.persona_id IS '이 줄을 만들 때 쓴 페르소나 → persona.persona_id. NULL = 페르소나 없이(기본 묶음의 줄, 페르소나 없이 다시 만든 줄). 옮겨 적은 줄은 바탕 줄의 값을 그대로 옮긴다. 질문과 함께 새로 나온 예상 꼬리 질문에도 같은 페르소나를 적는다 (결정, 2026-12-09 사용자 "권장안대로 수정해줘")';
COMMENT ON COLUMN experienced_question.generated_question_set_id IS '이 줄을 AI가 실제로 만든 묶음 → experienced_question_set.question_set_id. 이 묶음에서 만든 줄은 자기 묶음, 옮겨 적은 줄은 바탕 줄의 값을 그대로 옮긴다. 그 묶음이 면접위원 묶음이면 "다시 만든 줄"이고, 예상 꼬리 질문의 값이 위 질문과 다르면 꼬리 질문만 따로 다시 만든 것이다 (결정, 2026-12-09 사용자 "권장안대로 수정해줘")';
COMMENT ON COLUMN experienced_question_set.regeneration_scope IS '만든 범위 ALL(전체) · SELECTED(고른 질문만)';

-- 6. 묶음의 페르소나 칸 지우기(외래 키 · 인덱스도 함께 지워진다)
ALTER TABLE experienced_question_set DROP COLUMN persona_id;

-- 확인: 새 칸이 생기고 묶음의 persona_id 가 없어졌는지
-- SELECT table_name, column_name, nullable FROM user_tab_columns WHERE table_name IN ('NEW_GRAD_QUESTION', 'NEW_GRAD_QUESTION_SET', 'EXPERIENCED_QUESTION', 'EXPERIENCED_QUESTION_SET') AND column_name IN ('PERSONA_ID', 'GENERATED_QUESTION_SET_ID') ORDER BY 1, 2;
