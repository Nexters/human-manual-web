import logo from "@/assets/img/logo.png";
import splashBlocks from "@/assets/img/splash-blocks.png";
import splashBlocksXmas from "@/assets/img/splash-blocks-xmas.webp";
import { activeSeason } from "@/lib/season";

// 랜딩이 실제로 그릴 히어로 이미지를 기다려야 한다. 시즌이 켜지면 캐릭터가 시즌 에셋으로
// 바뀌므로, 기본 에셋만 기다리면 정작 화면에 뜨는 이미지는 렌더링 후에야 받기 시작해서
// 캐릭터 자리가 잠깐 비어 보인다.
export const splashImages = [logo, activeSeason() === "xmas" ? splashBlocksXmas : splashBlocks];
