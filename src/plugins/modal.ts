import { closeIcon } from "../const";
import {
  $,
  addClass,
  createElement,
  handleClassName,
  insertNode,
  isObject,
  isString,
  on,
  removeClass,
} from "../utils";
import { PopBoxOptions } from "./confirm.d";

const defaultCloseTime = 600;
export default class createPopBox {
  config: PopBoxOptions;
  defaultConfig: PopBoxOptions = {
    title: "提示",
    content: "默认内容",
    sure: () => this.close(defaultCloseTime),
    cancel: () => this.close(defaultCloseTime),
    showCancel: false,
    closeTime: defaultCloseTime,
    isClickModal: true,
    sureText: "确认",
    container: document.body,
    showClose: true,
  };
  $el: HTMLElement | null = null;
  constructor(options: string | PopBoxOptions) {
    this.config = this.defaultConfig;
    if (isString(options)) {
      this.config.content = <string>options;
    } else if (isObject(options)) {
      this.config = Object.assign(this.config, <PopBoxOptions>options);
    }
    this.render();
  }
  render() {
    const {
      title: defaultTitle,
      sureText: defaultSureText,
      showCancel: defaultShowCancel,
      showClose: defaultShowClose,
      content: defaultContent,
      container: defaultContainer,
      isClickModal: defaultIsClickModal,
      closeTime: defaultCloseTime,
      sure: defaultSure,
      cancel: defaultCancel,
    } = this.defaultConfig;
    const {
      title = defaultTitle,
      isClickModal = defaultIsClickModal,
      content = defaultContent,
      sureText = defaultSureText,
      cancelText = "取消",
      showCancel = defaultShowCancel,
      showClose = defaultShowClose,
      container = defaultContainer,
      closeTime = defaultCloseTime,
      sure = defaultSure,
      cancel = defaultCancel,
      align,
      rootClassName,
      footer,
    } = this.config;
    const renderTemplate = createElement(`
            <div class="ew-pop-box hidden${handleClassName(
              align
            )}${handleClassName(rootClassName)}">
                <div class="ew-pop-box-mask"></div>
                <div class="ew-pop-box-wrapper">
                    ${
                      title
                        ? `<div class="ew-pop-box-title">
                            ${title}
                            ${
                              showClose
                                ? `<span class="ew-pop-box-title-close-btn">${closeIcon()}</span>`
                                : ""
                            }
                        </div>`
                        : ""
                    }
                    <div class="ew-pop-box-content">${content}</div>
                    ${
                      isString(footer)
                        ? footer
                        : `<div class="ew-pop-box-footer">
                      <button class="ew-pop-box-footer-btn ew-pop-box-footer-sure-btn" type="button">${sureText}</button>
                      ${
                        showCancel
                          ? `<button class="ew-pop-box-footer-btn ew-pop-box-footer-cancel-btn" type="button">${cancelText}</button>`
                          : ""
                      }</div>`
                    }
                </div>
            </div>
        `);
    const existPopboxElement = $(".ew-pop-box", container);
    insertNode(container!, renderTemplate, existPopboxElement!);
    this.$el = $(".ew-pop-box", container) as HTMLElement;
    //  判断如果展示标题和关闭按钮或者允许点击遮罩层关闭
    if ((title && showClose) || isClickModal) {
      // 为弹出框容器元素绑定事件
      on(this.$el!, "click", (e) => {
        // 获取当前点击的目标元素，断言是一个html元素
        const target = e.target as HTMLElement;
        // 获取当前元素的className
        const baseClassName = target?.className;
        // 获取父元素的className,如果点击的是svg元素
        const clickedSvgClassName = target?.parentElement?.className;
        // 获取父元素的父元素的className,如果点击的是path元素
        const clickedSvgPathClassName =
          target?.parentElement?.parentElement?.className;
        const className = isString(baseClassName)
          ? baseClassName
          : isString(clickedSvgClassName)
            ? clickedSvgClassName
            : isString(clickedSvgPathClassName)
              ? clickedSvgPathClassName
              : "";

        //  判断目标元素存在并且存在className属性
        if (
          (className?.includes("ew-pop-box-mask") && isClickModal) ||
          className?.includes("ew-pop-box-title-close-btn")
        ) {
          // 调用关闭方法关闭抽屉，并回调一个方法将事件对象当作参数回调出去
          this.close(closeTime);
        }
      });
    }

    on(
      <HTMLElement>$(".ew-pop-box-footer-sure-btn", this.$el),
      "click",
      (e) => {
        sure?.(this, e);
      }
    );
    on(
      <HTMLElement>$(".ew-pop-box-footer-cancel-btn", this.$el),
      "click",
      (e) => {
        cancel?.(this, e);
      }
    );
    this.open(0);
  }
  baseToggle(status: boolean, time?: number) {
    //  从配置对象中获取关闭时间，这也是我们设计的参数
    const { closeTime } = this.config;
    setTimeout(() => {
      addClass(this.$el!, status ? "show" : "hidden");
      removeClass(this.$el!, status ? "hidden" : "show");
    }, time || closeTime);
  }

  async close(time?: number) {
    this.baseToggle(false, time);
  }
  open(time?: number) {
    this.baseToggle(true, time);
  }
}

export const ewConfirm = (options: PopBoxOptions | string) =>
  new createPopBox(options);

export type ConfirmInstance = ReturnType<typeof ewConfirm>;
