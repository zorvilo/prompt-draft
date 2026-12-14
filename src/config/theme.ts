import type { GlobalThemeOverrides } from "naive-ui";

// 主操作沿用正文的明暗反差。蓝色用于聚焦和状态提示。
export function createTheme(dark: boolean) {
  const surface = dark ? "#181818" : "#ffffff";
  const paper = dark ? "#212121" : "#ffffff";
  const ink = dark ? "#ffffff" : "#1a1c1f";
  const muted = dark ? "#bcbcbc" : "#606164";
  const line = dark ? "#303030" : "#e8e8e8";
  const selection = dark ? "#303030" : "#eaeaea";
  const hover = dark ? "#282828" : "#f2f2f2";
  const primaryHover = dark ? "#dfdfdf" : "#37393b";
  const accent = "#339cff";
  const focus = {
    borderFocus: `1px solid ${accent}`,
    boxShadowFocus: `0 0 0 2px ${accent}33`,
  };
  const variables = {
    "--canvas": surface,
    "--paper": paper,
    "--rail": dark ? "#141414" : "#f6f6f6",
    "--ink": ink,
    "--muted": muted,
    "--line": line,
    "--accent": accent,
    "--link": dark ? "#80bfff" : "#0968bf",
    "--selection": selection,
    "--hover": hover,
    "--bubble": dark ? "#303030" : "#f3f3f3",
    "--scroll-thumb": dark ? "#606060" : "#b9b9b9",
  };
  const overrides: GlobalThemeOverrides = {
    common: {
      fontFamily: '"Segoe UI", "Microsoft YaHei UI", sans-serif',
      borderRadius: "8px",
      primaryColor: ink,
      primaryColorHover: primaryHover,
      primaryColorPressed: dark ? "#cdcdcd" : "#0d0d0d",
      primaryColorSuppl: primaryHover,
      textColorBase: ink,
      textColor1: ink,
      textColor2: dark ? "#efefef" : "#303030",
      textColor3: muted,
      placeholderColor: dark ? "#a3a3a3" : "#707070",
      borderColor: dark ? "#414141" : "#dedede",
      dividerColor: line,
      bodyColor: surface,
      cardColor: paper,
      inputColor: paper,
      modalColor: paper,
      popoverColor: dark ? "#282828" : paper,
      hoverColor: hover,
    },
    Radio: { buttonTextColorActive: ink, buttonColorActive: selection },
    Switch: { railColorActive: "#1478d4" },
    Tooltip: { color: "#292929", textColor: "#ffffff" },
    Input: focus,
    InternalSelection: { ...focus, borderActive: focus.borderFocus },
  };
  return { variables, overrides };
}
