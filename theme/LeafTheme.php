<?php

namespace Themes\Leaf;

use App\Contracts\ThemeAbstract;
use App\Support\Attribute;
use Filament\Forms\Components\Checkbox;
use Filament\Forms\Components\CheckboxList;
use Filament\Forms\Components\CodeEditor;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\MarkdownEditor;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Components\Fieldset;
use Filament\Schemas\Components\Grid;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\Tabs;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;

/**
 * 绿叶 Leaf 主题
 *
 * 前端为单页应用（Vue3 + NaiveUI + Tailwind），通过 GET /api/v2/configs 的 data.site 读取本主题设置。
 * 首页模块（核心能力 / 应用场景 / FAQ）未填写时，前端会显示内置的默认文案。
 */
class LeafTheme extends ThemeAbstract
{
    public string $id = 'leaf';

    public string $name = '绿叶 Leaf';

    public ?string $description = '清新绿叶风格主题，首页含上传面板、数据统计、核心能力、应用场景、FAQ、友链与广告位，支持暗色模式与前后端分离部署。';

    public string $author = 'cold-sword';

    public string $version = '1.0.1';

    public ?string $url = 'https://github.com/cold-sword/lsky-leaf';

    /** 广告位所在的首页模块 */
    protected array $adModules = [
        'stats' => '数据统计',
        'features' => '核心能力',
        'scenarios' => '应用场景',
        'faq' => '常见问题',
    ];

    public function routes(): void
    {
        // 与默认主题一致：除 /api 外的所有前台请求都交给单页应用
        Route::any('/{any}', fn (): View => view("{$this->id}::index"))->where('any', '^(?!api).*');
    }

    public function configurable(): array
    {
        return [
            Tabs::make()->schema([
                Tabs\Tab::make('基础设置')->schema([
                    Grid::make()->schema([
                        TextInput::make('payload.title')->label('网站标题')->required()->minLength(1)->maxLength(60)
                            ->placeholder('请输入网站标题'),
                        TextInput::make('payload.subtitle')->label('网站副标题')->maxLength(60)
                            ->placeholder('请输入网站副标题'),
                    ]),
                    TextInput::make('payload.icon_url')->label('网站图标地址')
                        ->helperText('留空则使用主题内置的绿叶图标')
                        ->placeholder('例如 https://example.com/favicon.svg'),
                    Textarea::make('payload.logo_html')->label('Logo HTML 代码')->rows(3)
                        ->helperText('可填写 <img> 或 <svg>，填写后替换顶栏与页脚的图标和站点名称')
                        ->placeholder('<img src="https://example.com/logo.svg" class="h-8">'),
                    TextInput::make('payload.keywords')->label('网站关键字')->maxLength(255)
                        ->placeholder('请输入网站关键字，用英文逗号分隔'),
                    Textarea::make('payload.description')->label('网站描述')->maxLength(500)
                        ->helperText('用于搜索引擎优化，同时显示在页脚与登录页')
                        ->placeholder('请输入网站描述'),
                    TextInput::make('payload.homepage_title')->label('首页横幅标题')->maxLength(60)
                        ->helperText('留空则使用网站标题')
                        ->placeholder('请输入首页横幅标题'),
                    Textarea::make('payload.homepage_description')->label('首页横幅描述')->maxLength(400)
                        ->helperText('留空则依次使用网站副标题、网站描述')
                        ->placeholder('请输入首页横幅描述'),
                    MarkdownEditor::make('payload.notice')->label('弹出公告')
                        ->placeholder('支持 Markdown 语法，留空则不显示公告'),
                    CheckboxList::make('payload.user_login_types')->label('用户登录方式')
                        ->options(['email' => '邮箱', 'phone' => '手机号', 'username' => '用户名']),
                ]),

                Tabs\Tab::make('首页模块')->schema([
                    $this->iconRepeater('features', '核心能力', '首页「核心能力」卡片，建议 4 个；留空显示内置默认内容'),
                    $this->iconRepeater('scenarios', '应用场景', '首页「应用场景」条目，建议 4 个；留空显示内置默认内容'),
                    Repeater::make('payload.faq')->label('常见问题 FAQ')
                        ->schema([
                            TextInput::make('question')->label('问题')->required()->maxLength(120),
                            Textarea::make('answer')->label('答案')->required()->rows(3)->maxLength(1000),
                        ])
                        ->collapsible()
                        ->itemLabel(fn (array $state): ?string => $state['question'] ?? null)
                        ->defaultItems(0)
                        ->helperText('首页折叠问答；留空显示内置默认问题'),
                ]),

                Tabs\Tab::make('友情链接')->schema([
                    Repeater::make('payload.friend_links')->label('友情链接')
                        ->schema([
                            TextInput::make('name')->label('名称')->required()->maxLength(30),
                            TextInput::make('url')->label('链接地址')->required()->url(),
                        ])
                        ->columns(2)
                        ->defaultItems(0)
                        ->helperText('显示在页脚，新标签页打开'),
                ]),

                Tabs\Tab::make('广告设置')->schema(
                    array_map(fn (string $key, string $label) => $this->adSection($key, $label),
                        array_keys($this->adModules), $this->adModules)
                ),

                Tabs\Tab::make('动态效果')->schema([
                    Toggle::make('payload.leaf_effect')->label('首页绿叶动态背景')->default(true)
                        ->helperText('叶子跟随鼠标飘动，滚动页面时在各区块间变换阵型；访客系统开启「减少动态效果」时自动静止'),
                    Select::make('payload.leaf_density')->label('叶子密度')
                        ->options(['low' => '少', 'medium' => '适中', 'high' => '多'])->default('medium'),
                ]),

                Tabs\Tab::make('背景设置')->schema([
                    TextInput::make('payload.homepage_background_image_url')->label('首页背景图地址')->url()
                        ->helperText('以淡化方式铺在首页横幅背后')
                        ->placeholder('请输入首页背景图 URL'),
                    TextInput::make('payload.auth_page_background_image_url')->label('授权页背景图地址')->url()
                        ->helperText('显示在登录 / 注册页左侧品牌面板')
                        ->placeholder('请输入授权页背景图 URL'),
                    FileUpload::make('payload.homepage_background_images')->label('首页背景图')
                        ->multiple()->image()->imageEditor()->placeholder('上传首页背景图片（随机显示一张）'),
                    FileUpload::make('payload.auth_page_background_images')->label('授权页背景图')
                        ->multiple()->image()->imageEditor()->placeholder('上传授权页背景图片（随机显示一张）'),
                ]),

                Tabs\Tab::make('高级设置')->schema([
                    CodeEditor::make('payload.custom_css')->label('自定义 CSS')
                        ->language(CodeEditor\Enums\Language::Css)->columnSpanFull(),
                    CodeEditor::make('payload.custom_js')->label('自定义 JavaScript')
                        ->language(CodeEditor\Enums\Language::JavaScript)->columnSpanFull(),
                ]),
            ]),
        ];
    }

    public function casts(): array
    {
        return [
            'homepage_background_images' => new Attribute(
                get: fn ($value) => is_array($value) ? array_map(fn ($path) => $this->convertToFullUrl($path), $value) : []
            ),
            'auth_page_background_images' => new Attribute(
                get: fn ($value) => is_array($value) ? array_map(fn ($path) => $this->convertToFullUrl($path), $value) : []
            ),
        ];
    }

    /**
     * 图标 + 标题 + 描述 的列表（核心能力 / 应用场景）
     */
    protected function iconRepeater(string $key, string $label, string $help): Repeater
    {
        return Repeater::make("payload.{$key}")->label($label)
            ->schema([
                TextInput::make('icon')->label('图标')->maxLength(60)
                    ->placeholder('fa-link')
                    ->helperText('Font Awesome 6 免费图标名，如 fa-bolt、fa-shield-halved、fa-brands fa-github'),
                TextInput::make('title')->label('标题')->required()->maxLength(30),
                Textarea::make('desc')->label('描述')->rows(2)->maxLength(200),
            ])
            ->columns(1)
            ->collapsible()
            ->itemLabel(fn (array $state): ?string => $state['title'] ?? null)
            ->defaultItems(0)
            ->helperText($help);
    }

    /**
     * 首页模块左右两侧广告位（宽屏显示在两侧，窄屏排在模块下方）
     */
    protected function adSection(string $module, string $label): Section
    {
        $side = fn (string $side, string $sideLabel): Fieldset => Fieldset::make($sideLabel)->schema([
            Checkbox::make("payload.ads.{$module}.{$side}.enabled")->label('启用')->columnSpanFull(),
            Select::make("payload.ads.{$module}.{$side}.type")->label('类型')
                ->options(['image' => '图片链接', 'html' => 'HTML 代码'])->default('image'),
            TextInput::make("payload.ads.{$module}.{$side}.image_url")->label('图片地址')->url(),
            TextInput::make("payload.ads.{$module}.{$side}.link_url")->label('点击链接')->url(),
            Textarea::make("payload.ads.{$module}.{$side}.content")->label('HTML 内容')->rows(3)->columnSpanFull(),
        ])->columns(1);

        return Section::make("{$label}模块广告")
            ->collapsible()
            ->collapsed()
            ->columns(2)
            ->schema([$side('left', '左侧广告'), $side('right', '右侧广告')]);
    }

    /**
     * 将相对路径转换为完整 URL
     */
    protected function convertToFullUrl(?string $path): string
    {
        return $path ? Storage::url($path) : '';
    }
}
