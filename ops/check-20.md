# 상품 페이지 20개 대조

2026-12-29 08:41:12~08:45:24 KST에 내려받은 상품 HTML에서 분야별로 고른 20개는 이름, 판매가, 재고 표시가 모두 일치했다. 각 몰은 병렬로 조회했고 같은 몰의 요청 시작은 10초 이상 띄웠다. 구매 가능 표시는 주문 성공을 보장하지 않는다.

시작 전 [하이마트 robots.txt](https://www.e-himart.co.kr/robots.txt)는 전체 허용에 /app/mypage, /app/order 제외, [컴퓨존 robots.txt](https://www.compuzone.co.kr/robots.txt)는 전체 허용이었다. 두 상품 경로는 허용됐다.

하이마트는 JSON-LD와 상품명, 구매 버튼, 총액을 비교했다. 이름 앞에만 붙은 수리비 보상 문구는 화면대로 보존했다. 컴퓨존은 판매가에서 숨긴 요소를 제거하고 하단 상품명과 합계의 직접 텍스트, 구매 버튼을 대조했다. 1390955의 숨은 494,000원은 제외했다. 브라우저 렌더링 전 HTML 기준이다.

| 몰 · 번호                                                                                  | 이름                                                                                                   | 읽은 가격(원) | 표시 가격(원) | 재고      | 버튼     |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ------------: | ------------: | --------- | -------- |
| [하이마트 0074149757](https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0074149757) | 한컴/HP 옴니북3 16인치 인텔 코어5-120U/16GB/512GB/윈도우11홈 가성비 사무용 인강용 직장인 대학생 노트북 |     1,099,000 |     1,099,000 | 판매 중   | 구매하기 |
| [하이마트 0067431460](https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0067431460) | [2년 수리비보상] [상품평 작성시 3,500P 증정] 하이메이드 262L 일반냉장고 (R)RA300HM3N_00001             |       250,000 |       250,000 | 재고 없음 | SOLD OUT |
| [하이마트 0067083956](https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0067083956) | 쿠쿠전자 IH압력 전기밥솥(6인용) CRP-DHPFF0615FGW                                                       |       354,000 |       354,000 | 판매 중   | 구매하기 |
| [하이마트 0063387223](https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0063387223) | 벽걸이 에어컨 AR06D1150HZT 전국 기본설치비포함                                                         |       950,000 |       950,000 | 판매 중   | 구매하기 |
| [하이마트 0063251088](https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0063251088) | [유라] 전자동 커피머신 NEW E4 WHITE                                                                    |     2,490,000 |     2,490,000 | 판매 중   | 구매하기 |
| [하이마트 0060284082](https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0060284082) | [2년 수리비보상] 일반세탁기 9kg초과13kg이하 하이메이드                                                 |       291,000 |       291,000 | 재고 없음 | 판매종료 |
| [하이마트 0051507743](https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0051507743) | 대우디스플레이 TV FHD 100cm(40인치) 구글TV 각도고정 벽걸이형, DH4005FBS                                |       389,000 |       389,000 | 판매 중   | 구매하기 |
| [하이마트 0044038542](https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0044038542) | 클렌하임 듀얼 포터블 청소기                                                                            |        99,000 |        99,000 | 판매 중   | 구매하기 |
| [하이마트 0024781609](https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0024781609) | 고급형 20L 버튼식 전자레인지 RMW-C20S HM                                                               |        93,000 |        93,000 | 판매 중   | 구매하기 |
| [하이마트 0062582065](https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0062582065) | [리뷰 네페 10,000원 증정][온라인 공식인증점][PEIKOREA] MSI MAG 코어리퀴드 I360 (블랙)                  |       139,000 |       139,000 | 판매 중   | 구매하기 |
| [컴퓨존 640713](https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=640713)   | [HP] 컬러 레이저젯 프로 프린터 M155a (정품토너포함)                                                    |       319,000 |       319,000 | 판매 중   | 구매하기 |
| [컴퓨존 271901](https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=271901)   | [안랩] V3 Internet Security 9.0 (V3 인터넷 시큐리티) [기업용/처음사용자용/패키지(FPP)] [1년사용]       |        39,900 |        39,900 | 판매 중   | 구매하기 |
| [컴퓨존 1338199](https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1338199) | [LIAN-LI] Hydroshift II LCD-S 360TL [CPU쿨러] [화이트] ★단독 특가★                                     |       399,000 |       399,000 | 판매 중   | 구매하기 |
| [컴퓨존 1311618](https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1311618) | [RRP] 유선 마우스, AM-1500                                                                             |         1,440 |         1,440 | 판매 중   | 구매하기 |
| [컴퓨존 1300865](https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1300865) | [엔티스] ES 80PLUS STANDARD ATX3.1 [700W] [블랙] 벌크 ★200개 한정 단독 특가★                           |        44,100 |        44,100 | 판매 중   | 구매하기 |
| [컴퓨존 1245054](https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1245054) | [ABKO] 유,무선,블루투스 기계식 키보드, 앱코 K562 계산기 [적축] [블랙]                                  |        23,900 |        23,900 | 판매 중   | 구매하기 |
| [컴퓨존 1200554](https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1200554) | [LG전자] 울트라기어 게이밍 모니터 68.6cm 27GS50F                                                       |       206,000 |       206,000 | 판매 중   | 구매하기 |
| [컴퓨존 1159392](https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1159392) | [Meta] Meta Quest VR 기기 [메타퀘스트3 512GB]                                                          |       948,430 |       948,430 | 판매 중   | 구매하기 |
| [컴퓨존 1029663](https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1029663) | [RAZER] [레이저코리아] 무선 게이밍 헤드셋 블랙샤크 BlackShark V2 Pro 2023 [블랙]                       |       179,000 |       179,000 | 판매 중   | 구매하기 |
| [컴퓨존 1390955](https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1390955) | [ASUS] ★컴퓨존 단독★ 비보북 고15 BQ395W (N150/8GB/128G/Win11Home) [기본제품]                           |       498,000 |       498,000 | 판매 중   | 구매하기 |

## 표본 외 확인

전체 29건 중 컴퓨존 조립 PC 4개는 분야가 겹쳐 제외했다. 이 4건은 가격과 구매 표시가 맞았고 하단 제목으로 이름을 확인하지 못했다. 하이마트의 나머지 5건은 아래 사유로 자동 기록하지 않았다. 따라서 20/20은 선택한 표본의 일치율이다.

| 하이마트 번호           | 결과                                                                 |
| ----------------------- | -------------------------------------------------------------------- |
| 0064288552 · 0064594530 | JSON-LD OutOfStock과 구매하기 버튼이 충돌했다. 재고 판정을 보류한다. |
| 0072304802              | 구독신청 상품으로 일시불 JSON-LD가 없었다.                           |
| 0051774503              | 이동 응답으로 상품 자료가 없었다.                                    |
| 0055707109              | 상품 JSON-LD가 없었다.                                               |
