// 글꼴마다 첫 이름을 목록에 보이고, 나머지 이름은 검색과 설치 확인에 쓴다.
export const BODY_FONTS = [
  ['Pretendard', '프리텐다드'],
  ['Apple SD Gothic Neo', '애플 산돌고딕 네오'],
  ['Noto Sans KR', 'Noto Sans CJK KR', '노토 산스'],
  ['나눔고딕', 'NanumGothic', 'Nanum Gothic'],
  ['나눔바른고딕', 'NanumBarunGothic', 'Nanum Barun Gothic'],
  ['나눔스퀘어', 'NanumSquare', 'Nanum Square'],
  ['나눔명조', 'NanumMyeongjo', 'Nanum Myeongjo'],
  ['본고딕', 'Source Han Sans KR', 'Source Han Sans K'],
  ['본명조', 'Source Han Serif KR', 'Source Han Serif K'],
  ['Noto Serif KR', 'Noto Serif CJK KR', '노토 세리프'],
  ['KoPub돋움체', 'KoPubDotum', 'KoPubWorldDotum', 'KoPubWorld돋움체'],
  ['KoPub바탕체', 'KoPubBatang', 'KoPubWorldBatang', 'KoPubWorld바탕체'],
  ['리디바탕', 'RIDIBatang'],
  ['마루 부리', 'MaruBuri', 'MaruBuriOTF'],
  ['IBM Plex Sans KR', '플렉스 산스'],
  ['Spoqa Han Sans Neo', '스포카 한 산스 네오'],
  ['SUIT', '수트'],
  ['고운돋움', 'Gowun Dodum'],
  ['고운바탕', 'Gowun Batang'],
  ['AppleMyungjo', '애플명조'],
  ['맑은 고딕', 'Malgun Gothic']
]

export const CODE_FONTS = [
  ['JetBrains Mono', '젯브레인스 모노'],
  ['D2Coding', 'D2 코딩'],
  ['나눔고딕코딩', 'NanumGothicCoding', 'Nanum Gothic Coding'],
  ['Menlo', '멘로'],
  ['Monaco', '모나코'],
  ['SF Mono'],
  ['Fira Code', '피라 코드'],
  ['Cascadia Code', '캐스케이디아 코드'],
  ['Source Code Pro', '소스 코드 프로'],
  ['IBM Plex Mono', '플렉스 모노'],
  ['Hack'],
  ['Sarasa Mono K', '사라사 모노']
]

const normalize = (text: string) => text.normalize('NFC').toLowerCase().replace(/\s/g, '')

export function searchFonts<T extends { names: string[] }>(fonts: T[], query: string): T[] {
  const wanted = normalize(query)
  return fonts.filter(({ names }) => names.some((name) => normalize(name).includes(wanted)))
}

const SAMPLE = '한글 가나다 mmmwwwiiill 0123'

// 후보가 한쪽 대체 글꼴과 폭이 같아도 다른 쪽과는 달라서 구분된다.
function isInstalled(context: CanvasRenderingContext2D, name: string): boolean {
  const width = (family: string) => {
    context.font = `32px ${family}`
    return context.measureText(SAMPLE).width
  }
  return ['monospace', 'serif'].some((fallback) => width(`"${name}", ${fallback}`) !== width(fallback))
}

export type InstalledFont = { family: string; names: string[] }

export function installedFonts(fonts: string[][]): InstalledFont[] {
  const context = document.createElement('canvas').getContext('2d')!
  return fonts.flatMap((names) => {
    const family = names.find((name) => isInstalled(context, name))
    return family ? [{ family, names }] : []
  })
}
