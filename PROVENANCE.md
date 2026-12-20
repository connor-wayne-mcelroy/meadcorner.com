# Sources and permissions

Connor McElroy licenses the original code and documentation under [Apache 2.0](LICENSE). Development history includes AI-assisted changes credited to Claude. Third-party works retain their own terms. The official artwork is excluded. The four starter recipes in [the shared module](packages/brewing/recipe.ts) are original project content covered by the same license. This license does not cover recipes users save or share.

## Excluded assets

| Material | Origin and scope |
| --- | --- |
| Official brand assets | Official logos, icons, social graphics and branded screenshots are omitted from this checkout. No rights in historical copies of those assets are offered. See [brand guidelines](BRANDING.md). |

## Third-party notices

Keep upstream terms and credits with the material they cover. Review license changes when upgrading dependencies.

- The [query-string 7.1.3 patch](patches/query-string@7.1.3.patch) changes how the decoder is imported. The [MIT notice](patches/query-string-LICENSE.txt) comes from Sindre Sorhus's installed package.
- The web build emits third-party-notices.txt for rendered JavaScript modules. [Firebase](apps/web/firebase-LICENSE.txt) and [Google Material Icons](apps/web/material-icons-LICENSE.txt) have separate license texts. See [Google's artwork terms](https://developers.google.com/fonts/docs/material_icons#licensing).
- Mobile Settings displays the bundled [notices](apps/native/assets/notices.json) offline. These include the MIT notices for Expo vector icons 15.1.1 and its vendored React Native Vector Icons code, [Feather](https://github.com/feathericons/feather/blob/v4.29.2/LICENSE) and [Ionicons](https://github.com/ionic-team/ionicons/blob/v7.4.0/LICENSE), plus [Pictogrammers](https://github.com/Templarian/MaterialDesign/blob/master/LICENSE) terms for MaterialCommunityIcons. The Apache 2.0 text comes from the Material Symbols 0.4.34 package. Its seven font weights appear in the Android preview.
- The preview check compares exported font bytes to installed files and checks credits in both JavaScript exports. Before distributing binaries, review the actual packaged resources, native libraries, transitive dependencies and any additional notices. Review server or container distributions separately.
